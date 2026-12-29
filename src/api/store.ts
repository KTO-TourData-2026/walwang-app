import { apiClient } from "@/api/client";
import { getDemoMode } from "@/api/demo";
import { API_ENDPOINTS } from "@/api/endpoints";
import { mapCategory, toServerSize, toSizeKey } from "@/api/mappers";
import type { CourseStoreResponse } from "@/types/course";
import type { PlaceStatus, Place, SizeKey } from "@/types/place";
import type { Review, ReviewResponse } from "@/types/review";
import type {
  ServerStatus,
  SizeCounts,
  SizeStatusResponse,
  StoreCardResponse,
  StoreDetail,
  StoreDetailResponse,
} from "@/types/store";

// store 도메인 단일 호출 함수. 서버 원본을 이 파일(경계)에서 앱 타입으로 매핑한다.

const STATUS_MAP: Record<ServerStatus, PlaceStatus> = {
  POSSIBLE: "allowed",
  IMPOSSIBLE: "denied",
  UNKNOWN: "unknown",
};

// 크기별 상태 배열 → Record. 빠진 크기는 미확인(unknown)으로 채운다.
function foldSizeStatus(
  list: SizeStatusResponse[] | undefined,
): Record<SizeKey, PlaceStatus> {
  const result: Record<SizeKey, PlaceStatus> = {
    smallMedium: "unknown",
    large: "unknown",
  };
  for (const item of list ?? []) {
    result[toSizeKey(item.size)] = STATUS_MAP[item.status] ?? "unknown";
  }
  return result;
}

// 공식 검증 장소는 미확인을 가능으로 올린다. 리뷰로 불가가 확정된 크기는 그대로 둔다.
function mapSizeStatus(
  list: SizeStatusResponse[] | undefined,
  petVerified: boolean,
): Record<SizeKey, PlaceStatus> {
  const status = foldSizeStatus(list);
  if (!petVerified) {
    return status;
  }
  const lift = (value: PlaceStatus) =>
    value === "unknown" ? "allowed" : value;
  return { smallMedium: lift(status.smallMedium), large: lift(status.large) };
}

function foldSizeCounts(list: SizeStatusResponse[] | undefined): SizeCounts {
  const result: SizeCounts = {
    smallMedium: { possible: 0, impossible: 0 },
    large: { possible: 0, impossible: 0 },
  };
  for (const item of list ?? []) {
    result[toSizeKey(item.size)] = {
      possible: item.possibleCount ?? 0,
      impossible: item.impossibleCount ?? 0,
    };
  }
  return result;
}

function mapStoreCard(res: StoreCardResponse): Place {
  return {
    id: String(res.storeId),
    name: res.displayName ?? res.storeName,
    category: mapCategory(res.type),
    location: res.address,
    latitude: res.geog?.lat ?? 0,
    longitude: res.geog?.lng ?? 0,
    sizeStatus: mapSizeStatus(res.sizeStatus, res.petVerified ?? false),
  };
}

function mapStoreDetail(res: StoreDetailResponse): StoreDetail {
  const petVerified = res.petVerified ?? false;
  return {
    id: String(res.storeId),
    name: res.name,
    category: mapCategory(res.type),
    location: res.address,
    latitude: res.geog?.lat ?? 0,
    longitude: res.geog?.lng ?? 0,
    sizeStatus: mapSizeStatus(res.sizeStatus, petVerified),
    // reviewCount는 서버에 없어 확인 리뷰(가능+불가) 합으로 파생한다.
    reviewCount: (res.possibleCount ?? 0) + (res.impossibleCount ?? 0),
    lastVerifiedAt: res.lastVerifiedAt ?? null,
    tags: res.tags ?? [],
    openTime: res.openTime ?? null,
    closeTime: res.closeTime ?? null,
    thumbnailUrls: res.thumbnailUrls ?? [],
    sizeCounts: foldSizeCounts(res.sizeStatus),
    petVerified,
    petInfoSource: res.petInfoSource ?? null,
  };
}

// 서버 허용 최대 개수. 넘으면 400이다.
const STORES_LIMIT = 300;

export interface StoresQueryParams {
  lat: number;
  lng: number;
  /** 미터. 서버 허용 최대 5000. */
  radius: number;
}

export async function getStores(params: StoresQueryParams): Promise<Place[]> {
  const { data } = await apiClient.get<StoreCardResponse[]>(
    API_ENDPOINTS.store.list,
    { params: { ...params, limit: STORES_LIMIT, demo: getDemoMode() } },
  );
  return data.map(mapStoreCard);
}

// 좌표를 보내면 가까운 순, 안 보내면 이름순이다. 하나만 보내면 400.
export async function searchStores(
  keyword: string,
  { lat, lng }: { lat: number; lng: number },
): Promise<Place[]> {
  const { data } = await apiClient.get<StoreCardResponse[]>(
    API_ENDPOINTS.store.search,
    { params: { keyword, lat, lng, demo: getDemoMode() } },
  );
  return data.map(mapStoreCard);
}

export async function getStoreDetail(storeId: string): Promise<StoreDetail> {
  const { data } = await apiClient.get<StoreDetailResponse>(
    API_ENDPOINTS.store.detail(storeId),
    { params: { demo: getDemoMode() } },
  );
  return mapStoreDetail(data);
}

const SAVED_STORES_PAGE_SIZE = 20;

// 저장한 장소 목록(`GET /user/store`). 응답은 지도 카드와 같은 StoreCardResponse[]라
// mapStoreCard를 그대로 재사용한다.
// 가게 상세의 하트도 이 목록으로 판단하므로 마지막 페이지까지 받는다.
export async function getSavedStores(): Promise<Place[]> {
  const demo = getDemoMode();
  const places = new Map<string, Place>();

  for (let page = 0; ; page += 1) {
    const { data } = await apiClient.get<StoreCardResponse[]>(
      API_ENDPOINTS.user.savedStores,
      { params: { page, size: SAVED_STORES_PAGE_SIZE, demo } },
    );
    const countBefore = places.size;
    for (const place of data.map(mapStoreCard)) {
      places.set(place.id, place);
    }
    // 새로 받은 장소가 없으면 멈춰, 같은 페이지가 반복돼도 끝나게 한다.
    if (data.length < SAVED_STORES_PAGE_SIZE || places.size === countBefore) {
      return [...places.values()];
    }
  }
}

// 장소 저장/해제(`POST`/`DELETE /stores/{storeId}/save`). 바디·응답 본문 없음.
// 저장·해제 모두 (user, storeId)로 스코프되므로 어느 공간인지 알려면 demo가 필요하다.
// 저장(POST)은 스웨거에 demo가 있고, 해제(DELETE)는 스웨거에 빠져 있으나 대칭을 맞춰
// 방어적으로 함께 보낸다(백엔드에 DELETE에도 demo 파라미터 추가 요청 필요).
export async function saveStore(storeId: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.store.save(storeId), undefined, {
    params: { demo: getDemoMode() },
  });
}

export async function unsaveStore(storeId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.store.save(storeId), {
    params: { demo: getDemoMode() },
  });
}

// 응답엔 placeId가 없어 요청한 storeId로 채운다(목·화면 연결용).
function mapReview(res: ReviewResponse, storeId: string): Review {
  return {
    id: String(res.reviewId),
    placeId: storeId,
    nickname: res.nickname,
    author: res.author ?? null,
    dogAllowed: res.dogAllowed,
    dogSize: toSizeKey(res.dogSize),
    photoUrl: res.photoUrl ?? null,
    thumbnailUrl: res.thumbnailUrl ?? null,
    content: res.content ?? null,
    tags: res.tags ?? [],
    createdAt: res.createdAt,
    mine: res.mine ?? false,
  };
}

// 거절 완료(S-12) 대체 장소. 응답은 코스 지점과 동일 DTO(CourseStoreResponse[])라
// mapCategory·STATUS_MAP를 재사용한다. 서버는 요청한 size 기준으로 status를 주므로
// 해당 크기에만 상태를 채운다.
function mapAlternative(res: CourseStoreResponse, size: SizeKey): Place {
  const sizeStatus: Record<SizeKey, PlaceStatus> = {
    smallMedium: "unknown",
    large: "unknown",
  };
  sizeStatus[size] =
    (res.status ? STATUS_MAP[res.status] : undefined) ?? "unknown";
  return {
    id: String(res.storeId),
    name: res.name,
    category: mapCategory(res.type),
    location: res.address ?? "",
    latitude: res.lat ?? 0,
    longitude: res.lng ?? 0,
    sizeStatus,
  };
}

// `GET /stores/{storeId}/alternatives`. size(SMALL_MEDIUM/LARGE) 쿼리 필수.
export async function getAlternativeStores(
  storeId: string,
  size: SizeKey,
): Promise<Place[]> {
  const { data } = await apiClient.get<CourseStoreResponse[]>(
    API_ENDPOINTS.store.alternatives(storeId),
    {
      params: {
        size: toServerSize(size),
        demo: getDemoMode(),
      },
    },
  );
  return data.map((item) => mapAlternative(item, size));
}

// 가게 리뷰 목록(상세 최근 리뷰·전체보기). 최신순은 서버 정렬을 따른다.
export async function getStoreReviews(
  storeId: string,
  page = 0,
  size = 20,
): Promise<Review[]> {
  const { data } = await apiClient.get<ReviewResponse[]>(
    API_ENDPOINTS.store.reviews(storeId),
    { params: { page, size, demo: getDemoMode() } },
  );
  return data.map((review) => mapReview(review, storeId));
}
