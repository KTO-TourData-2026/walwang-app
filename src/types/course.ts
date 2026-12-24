/**
 * 코스 추천/저장 API 스펙(swagger `/v3/api-docs` 기준). 추천(S-10/S-11)·저장 탭(S-15).
 * 임의로 바꾸지 말 것 — 바꾸려면 백엔드 담당과 먼저 합의한다.
 * 서버 원본은 경계(`src/api/course.ts`)에서 앱 타입(camelCase·enum)으로 매핑한다.
 */
import type { Category, SizeKey } from "@/types/place";
import type { ServerSize, ServerStatus } from "@/types/store";

// ── 서버 enum ──────────────────────────────────────────────

export type ServerPurpose =
  "WALK" | "CAFE" | "RESTAURANT" | "SHOPPING" | "PLAY";
export type ServerDuration = "SHORT" | "HALF_DAY" | "FULL_DAY";

// ── 서버 응답 DTO ──────────────────────────────────────────

/**
 * 코스를 이루는 지점 하나(`CourseResponse.stores[]`). 지점별 leg 정보는 없다.
 * stores[0]은 출발 위치로, storeId가 STARTING_POINT_ID(더미)이고
 * type·address·status가 null로 온다(진짜 가게가 아님).
 */
export interface CourseStoreResponse {
  storeId: string;
  name: string;
  type: string | null;
  lat: number;
  lng: number;
  address: string | null;
  /** 방문 순서(0=출발 위치, 가게는 1부터). 정렬·순번 핀에 쓴다. */
  arrivalOrder: number;
  status: ServerStatus | null;
  reviewCount: number;
  tags: string[];
}

/** 코스와 함께 내려오는 인근 장소(`CourseResponse.nearby[]`). storeId는 아직 미제공(문의 중). */
export interface NearbyPlaceResponse {
  title: string;
  type: string;
  address: string;
  lat: number;
  lng: number;
  imageUrl: string | null;
  source: string | null;
  storeId?: string | null;
}

/** 지점 간 이동 구간(`CourseResponse.legs[]`, 길이 = 지점 수 - 1). */
export interface CourseLegResponse {
  fromIndex: number;
  toIndex: number;
  /** m */
  distance: number;
  /** 분(도보) */
  duration: number;
}

/** `POST /courses/recommend`·`GET /courses/{id}` 공통 응답. */
export interface CourseResponse {
  id: string;
  title: string;
  dogSize: ServerSize;
  purposes: ServerPurpose[];
  duration: ServerDuration;
  /** m */
  totalDistance: number;
  /** 분(도보) */
  totalDuration: number;
  /** 티맵 보행자 경로 좌표쌍 배열([lat, lng]로 가정 — api/course.ts 참고). */
  walkPath: number[][] | null;
  description: string | null;
  relaxed: boolean;
  stores: CourseStoreResponse[];
  legs: CourseLegResponse[];
  nearby: NearbyPlaceResponse[];
}

/** `POST /courses/recommend` 요청 바디. */
export interface CourseRecommendRequestBody {
  dogSize: ServerSize;
  purposes: ServerPurpose[];
  duration: ServerDuration;
  lat: number;
  lng: number;
  /** 코스에 넣을 출발 가게. 서버가 첫 가게로 두고 추천 개수에 포함한다. */
  startStoreId?: string;
  tags?: string[];
}

/** `POST /courses/compose` 요청 바디. 출발점은 startStoreId > lat·lng > 첫 가게 순으로 정해진다. */
export interface CourseComposeRequestBody {
  dogSize: ServerSize;
  duration: ServerDuration;
  startStoreId?: string;
  lat?: number;
  lng?: number;
  /** 2~5곳, 순서 = 방문 순서. 출발 가게도 직접 넣어야 결과에 포함된다. */
  storeIds: string[];
}

/** `POST /courses` 요청 바디(저장). */
export interface CourseSaveRequestBody {
  title: string;
  dogSize: ServerSize;
  purposes: ServerPurpose[];
  duration: ServerDuration;
  description?: string;
  storeIds: string[];
  startStoreId?: string;
}

/** `POST /courses` 응답 — 저장된 코스 id만 온다(상세는 재조회). */
export interface CourseCreateResponse {
  courseId: string;
}

/** `PATCH /user/me/saved-courses/{id}` 요청 바디. */
export interface CourseRenameRequestBody {
  title: string;
}

/** `GET /user/me/saved-courses`의 코스 요약 한 건. */
export interface SavedCourseSummaryResponse {
  courseId: string;
  title: string;
  storeCount: number;
  storeNames: string[];
  totalDistance: number;
  totalDuration: number;
  dogSize: ServerSize;
  createdAt: string;
}

/** `GET /user/me/saved-courses` 응답 봉투. */
export interface SavedCourseListResponse {
  courses: SavedCourseSummaryResponse[];
}

// ── 앱 타입 ────────────────────────────────────────────────

/**
 * 서버가 코스 시작 지점을 가게 형태로 stores[0]에 끼워 보낼 때 쓰는 고정 storeId(더미).
 * 진짜 가게가 아니므로 상세 이동 대상이 아니고, 번호·지점 수·저장 storeIds에서 제외한다.
 */
export const STARTING_POINT_ID = "00000000-0000-0000-0000-000000000000";

/** 코스 목적. 서버 enum과 1:1(경계에서 매핑). */
export type CoursePurpose = "walk" | "meal" | "cafe" | "shopping" | "play";

/** 코스 소요 시간. 시간 → 지점 수로 매핑된다(상수 참고). */
export type CourseDuration = "hour" | "halfDay" | "fullDay";

export interface Coordinate {
  latitude: number;
  longitude: number;
}

/** 사용자가 검색으로 직접 지정한 출발 지점(GPS 미사용). */
export interface StartPoint extends Coordinate {
  storeId: string;
  /** 표시용 라벨(선택한 가게·장소명). */
  label: string;
}

/**
 * `POST /courses/recommend` 요청(앱 형태).
 * tags는 한글 해시태그로 받고 api 경계에서 서버 코드로 바꾼다.
 */
export interface CourseRecommendRequest {
  size: SizeKey;
  purposes: CoursePurpose[];
  duration: CourseDuration;
  start: Coordinate;
  /** 출발 가게를 코스에 넣을 때만 채운다. 없으면 start는 출발 위치로만 쓰인다. */
  startStoreId?: string;
  tags?: string[];
}

export interface CourseWaypoint {
  placeId: string;
  name: string;
  category: Category;
  latitude: number;
  longitude: number;
  /** 서버가 끼워 준 출발 위치면 true(placeId === STARTING_POINT_ID). 번호·상세이동·저장에서 제외한다. */
  isStart: boolean;
  // 이 지점 → 다음 지점 이동(코스 legs에서 매핑). 마지막 지점은 null.
  legToNext: {
    distance: number;
    duration: number;
  } | null;
}

export interface NearbyPlace {
  title: string;
  category: Category;
  latitude: number;
  longitude: number;
  imageUrl: string | null;
  source: string | null;
  // storeId가 오면 실제 가게 상세로, 없으면 프리뷰로 연다.
  storeId: string | null;
  address: string | null;
}

/** 저장 목록(S-15 코스 탭)용 요약(`GET /user/me/saved-courses`). */
export interface SavedCoursePreview {
  id: string;
  title: string;
  size: SizeKey;
  storeCount: number;
  storeNames: string[];
  totalDistance: number;
  totalTime: number;
  createdAt: string;
}

/** 추천/상세 코스(S-11). 저장 시에도 이 지점들(storeIds)을 재사용한다. */
export interface Course {
  id: string;
  /** 서버 생성 제목. 저장 요청에도 그대로 쓴다. */
  title: string;
  description: string | null;
  size: SizeKey;
  purposes: CoursePurpose[];
  duration: CourseDuration;
  /** 코스에 넣은 출발 가게 id. 넣지 않았거나 저장 코스를 조회한 경우 null. */
  startStoreId: string | null;
  waypoints: CourseWaypoint[];
  /** 티맵 보행자 경로 좌표. 경로 API 실패 시 null → 순번 핀 직선 연결. */
  walkPath: Coordinate[] | null;
  /** 총 거리(m). walkPath가 null이면 직선 기준. */
  totalDistance: number;
  /** 총 소요(분, 도보). */
  totalTime: number;
  /** true면 조건 맞는 장소가 부족해 조건을 완화한 결과("조건을 조금 넓혔어요"). */
  relaxed: boolean;
  /** 코스와 별개로 함께 내려오는 인근 장소(방어적 표시). */
  nearby: NearbyPlace[];
}
