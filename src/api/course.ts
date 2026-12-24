import { apiClient, idempotencyHeader } from "@/api/client";
import { getDemoMode } from "@/api/demo";
import { API_ENDPOINTS } from "@/api/endpoints";
import {
  mapCategory,
  toServerSize,
  toServerTags,
  toSizeKey,
} from "@/api/mappers";
import {
  STARTING_POINT_ID,
  type Coordinate,
  type Course,
  type CourseComposeRequestBody,
  type CourseCreateResponse,
  type CourseDuration,
  type CourseLegResponse,
  type CoursePurpose,
  type CourseRecommendRequest,
  type CourseRecommendRequestBody,
  type CourseResponse,
  type CourseSaveRequestBody,
  type CourseStoreResponse,
  type CourseWaypoint,
  type NearbyPlace,
  type NearbyPlaceResponse,
  type SavedCoursePreview,
  type SavedCourseListResponse,
  type SavedCourseSummaryResponse,
  type ServerDuration,
  type ServerPurpose,
} from "@/types/course";

const PURPOSE_TO_SERVER: Record<CoursePurpose, ServerPurpose> = {
  walk: "WALK",
  meal: "RESTAURANT",
  cafe: "CAFE",
  shopping: "SHOPPING",
  play: "PLAY",
};

const PURPOSE_FROM_SERVER: Record<ServerPurpose, CoursePurpose> = {
  WALK: "walk",
  RESTAURANT: "meal",
  CAFE: "cafe",
  SHOPPING: "shopping",
  PLAY: "play",
};

const DURATION_TO_SERVER: Record<CourseDuration, ServerDuration> = {
  hour: "SHORT",
  halfDay: "HALF_DAY",
  fullDay: "FULL_DAY",
};

const DURATION_FROM_SERVER: Record<ServerDuration, CourseDuration> = {
  SHORT: "hour",
  HALF_DAY: "halfDay",
  FULL_DAY: "fullDay",
};

// 좌표가 문자열·null로 와도 지도가 NaN으로 터지지 않게 유한 숫자로 강제한다.
function toNum(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

function isRenderableCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)
  );
}

function mapWaypoint(
  store: CourseStoreResponse,
  leg: CourseLegResponse | undefined,
): CourseWaypoint {
  return {
    placeId: String(store.storeId),
    name: store.name,
    category: mapCategory(store.type),
    latitude: toNum(store.lat),
    longitude: toNum(store.lng),
    isStart: String(store.storeId) === STARTING_POINT_ID,
    legToNext: leg
      ? { distance: toNum(leg.distance), duration: toNum(leg.duration) }
      : null,
  };
}

// swagger에 좌표 순서 명시가 없어 서버 GeoPoint({ lat, lng })에 맞춰 [lat, lng]로 가정한다.
// 데모에서 경로가 어긋나면 이 매핑만 뒤집으면 된다.
function mapWalkPath(path: number[][] | null | undefined): Coordinate[] | null {
  if (!path || path.length === 0) {
    return null;
  }
  const coords = path
    .filter((pair) => Array.isArray(pair) && pair.length >= 2)
    .map(([lat, lng]) => ({ latitude: toNum(lat), longitude: toNum(lng) }))
    .filter((coord) => isRenderableCoord(coord.latitude, coord.longitude));
  return coords.length > 0 ? coords : null;
}

function mapNearby(place: NearbyPlaceResponse): NearbyPlace {
  return {
    title: place.title,
    category: mapCategory(place.type),
    latitude: toNum(place.lat),
    longitude: toNum(place.lng),
    imageUrl: place.imageUrl ?? null,
    source: place.source ?? null,
    // storeId는 스키마 확정 대기 — 아직 없으면 상세 이동 대신 프리뷰로 연다.
    storeId: place.storeId ?? null,
    address: place.address ?? null,
  };
}

function mapCourse(
  res: CourseResponse,
  startStoreId: string | null = null,
): Course {
  const stores = [...(res.stores ?? [])].sort(
    (a, b) => (a.arrivalOrder ?? 0) - (b.arrivalOrder ?? 0),
  );
  // legs는 코스 레벨 이동 구간(길이 = 지점 수 - 1). fromIndex로 "현재 → 다음" 구간만
  // 매핑해 누락·비연속에도 지점이 밀리지 않게 한다. 0/1-base는 fromIndex 최소값으로 판별.
  const legs = res.legs ?? [];
  const legBase = legs.length
    ? Math.min(...legs.map((leg) => leg.fromIndex ?? 0))
    : 0;
  const legByFrom = new Map(legs.map((leg) => [leg.fromIndex, leg]));
  const waypoints = stores.map((store, index) => {
    const leg = legByFrom.get(legBase + index);
    return mapWaypoint(
      store,
      leg?.toIndex === legBase + index + 1 ? leg : undefined,
    );
  });
  return {
    id: String(res.id),
    title: res.title,
    description: res.description ?? null,
    size: toSizeKey(res.dogSize),
    purposes: (res.purposes ?? [])
      .map((purpose) => PURPOSE_FROM_SERVER[purpose])
      .filter((purpose): purpose is CoursePurpose => Boolean(purpose)),
    duration: DURATION_FROM_SERVER[res.duration] ?? "halfDay",
    startStoreId,
    // 출발 가게를 넣은 코스는 더미 출발점과 1번 가게가 같은 곳이라 더미를 뺀다.
    waypoints: startStoreId
      ? waypoints.filter((waypoint) => !waypoint.isStart)
      : waypoints,
    walkPath: mapWalkPath(res.walkPath),
    totalDistance: res.totalDistance ?? 0,
    totalTime: res.totalDuration ?? 0,
    relaxed: res.relaxed ?? false,
    nearby: (res.nearby ?? [])
      .map(mapNearby)
      .filter((place) => isRenderableCoord(place.latitude, place.longitude)),
  };
}

function mapSavedCourse(res: SavedCourseSummaryResponse): SavedCoursePreview {
  return {
    id: String(res.courseId),
    title: res.title,
    size: toSizeKey(res.dogSize),
    storeCount: res.storeCount ?? res.storeNames?.length ?? 0,
    storeNames: res.storeNames ?? [],
    totalDistance: res.totalDistance ?? 0,
    totalTime: res.totalDuration ?? 0,
    createdAt: res.createdAt,
  };
}

// 추천·재계산은 경로 계산까지 해서 기본 제한(10초)을 넘길 때가 있다.
const ROUTE_TIMEOUT = 30_000;

function toRecommendBody(
  request: CourseRecommendRequest,
): CourseRecommendRequestBody {
  const tags = toServerTags(request.tags ?? []);
  return {
    dogSize: toServerSize(request.size),
    purposes: request.purposes.map((purpose) => PURPOSE_TO_SERVER[purpose]),
    duration: DURATION_TO_SERVER[request.duration],
    lat: request.start.latitude,
    lng: request.start.longitude,
    ...(request.startStoreId ? { startStoreId: request.startStoreId } : {}),
    ...(tags.length > 0 ? { tags } : {}),
  };
}

function toSaveBody(course: Course): CourseSaveRequestBody {
  return {
    title: course.title,
    dogSize: toServerSize(course.size),
    purposes: course.purposes.map((purpose) => PURPOSE_TO_SERVER[purpose]),
    duration: DURATION_TO_SERVER[course.duration],
    ...(course.description ? { description: course.description } : {}),
    // 출발 위치(더미 storeId)는 진짜 가게가 아니므로 저장 대상에서 제외한다.
    storeIds: course.waypoints
      .filter((waypoint) => !waypoint.isStart)
      .map((waypoint) => waypoint.placeId),
    ...(course.startStoreId ? { startStoreId: course.startStoreId } : {}),
  };
}

function toComposeBody(
  course: Course,
  storeIds: string[],
): CourseComposeRequestBody {
  const start = course.waypoints.find((waypoint) => waypoint.isStart);
  return {
    dogSize: toServerSize(course.size),
    duration: DURATION_TO_SERVER[course.duration],
    ...(course.startStoreId
      ? { startStoreId: course.startStoreId }
      : start
        ? { lat: start.latitude, lng: start.longitude }
        : {}),
    storeIds,
  };
}

// 조회는 현재 모드(getDemoMode)를 붙이고, 쓰기 중 이름변경·삭제엔 붙이지 않는다(§3 예외).
// 저장(POST /courses)은 조회와 공간을 맞춰야 하므로 붙인다.

export async function recommendCourse(
  request: CourseRecommendRequest,
): Promise<Course> {
  const { data } = await apiClient.post<CourseResponse>(
    API_ENDPOINTS.course.recommend,
    toRecommendBody(request),
    { params: { demo: getDemoMode() }, timeout: ROUTE_TIMEOUT },
  );
  return mapCourse(data, request.startStoreId ?? null);
}

// compose 응답은 title이 null, purposes가 빈 배열이라 추천받은 값을 유지한다(purposes가 비면 저장이 400).
export async function composeCourse(
  course: Course,
  storeIds: string[],
): Promise<Course> {
  const { data } = await apiClient.post<CourseResponse>(
    API_ENDPOINTS.course.compose,
    toComposeBody(course, storeIds),
    { params: { demo: getDemoMode() }, timeout: ROUTE_TIMEOUT },
  );
  return {
    ...mapCourse(data, course.startStoreId),
    title: course.title,
    description: course.description,
    purposes: course.purposes,
    relaxed: course.relaxed,
  };
}

// 데모 공간은 분리돼 있어 저장·조회 모두 demo=true여야 매칭된다(안 맞으면 404).
// 응답은 courseId만 → 상세는 재조회로 렌더한다.
export async function saveCourse(
  course: Course,
  idempotencyKey: string,
): Promise<string> {
  const { data } = await apiClient.post<CourseCreateResponse>(
    API_ENDPOINTS.course.base,
    toSaveBody(course),
    {
      params: { demo: getDemoMode() },
      headers: idempotencyHeader(idempotencyKey),
    },
  );
  return String(data.courseId);
}

// 시연에서 저장한 코스는 demo=true로만 조회된다(POST /courses도 demo로 저장하므로 일치).
export async function getCourseDetail(courseId: string): Promise<Course> {
  const { data } = await apiClient.get<CourseResponse>(
    API_ENDPOINTS.course.detail(courseId),
    { params: { demo: getDemoMode() } },
  );
  return mergeSavedStart(mapCourse(data));
}

// 상세 응답에는 startStoreId가 없다. 더미 출발점에서 첫 가게까지 거리가 0이면
// 그 가게에서 출발하는 코스이므로 더미를 빼고 첫 가게를 출발 가게로 본다.
function mergeSavedStart(course: Course): Course {
  const [start, first] = course.waypoints;
  const distance = start?.legToNext?.distance;
  if (!start?.isStart || !first || distance === undefined || distance >= 1) {
    return course;
  }
  return {
    ...course,
    startStoreId: first.placeId,
    waypoints: course.waypoints.slice(1),
  };
}

export async function getSavedCourses(): Promise<SavedCoursePreview[]> {
  const { data } = await apiClient.get<SavedCourseListResponse>(
    API_ENDPOINTS.user.savedCourses,
    { params: { demo: getDemoMode() } },
  );
  return (data.courses ?? []).map(mapSavedCourse);
}

export async function renameCourse(
  courseId: string,
  title: string,
): Promise<void> {
  await apiClient.patch(API_ENDPOINTS.user.savedCourseDetail(courseId), {
    title,
  });
}

export async function deleteCourse(courseId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.course.detail(courseId));
}
