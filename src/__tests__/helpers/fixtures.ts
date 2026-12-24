import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/api/client";
import {
  STARTING_POINT_ID,
  type CourseResponse,
  type CourseStoreResponse,
} from "@/types/course";
import type { CommentResponse } from "@/types/passport";
import type { PublicProfile } from "@/types/profile";
import type { ReviewResponse } from "@/types/review";
import type { StoreCardResponse, StoreDetailResponse } from "@/types/store";
import type { UserProfileResponse } from "@/types/user";

import { fail, on, reply } from "./server";
import { secureStorage } from "./storage";

export const CREATED_AT = "2026-12-01T10:00:00";

export const me = (
  patch: Partial<UserProfileResponse> = {},
): UserProfileResponse => ({
  userId: "me",
  email: "me@test.com",
  nickname: "왈왕이",
  reviewCount: 3,
  stampCount: 2,
  savedStoreCount: 0,
  loginType: "EMAIL",
  kakaoLinked: false,
  profileImageUrl: null,
  profileVisibility: "PRIVATE",
  friendCount: 1,
  hasUnreadFriendRequest: false,
  friendCode: "MYCODE12",
  ...patch,
});

export const storeCard = (
  id: string,
  patch: Partial<StoreCardResponse> = {},
): StoreCardResponse => ({
  storeId: id,
  storeName: `가게 ${id}`,
  displayName: null,
  geog: { lat: 37.54, lng: 127.04 },
  address: "서울 성동구",
  type: "CAFE",
  sizeStatus: [],
  ...patch,
});

export const storeDetail = (
  patch: Partial<StoreDetailResponse> = {},
): StoreDetailResponse => ({
  storeId: "s1",
  name: "멍멍카페",
  geog: { lat: 37.54, lng: 127.04 },
  address: "서울 성동구",
  type: "CAFE",
  tags: [],
  openTime: null,
  closeTime: null,
  possibleCount: 1,
  impossibleCount: 0,
  lastVerifiedAt: null,
  sizeStatus: [],
  thumbnailUrls: [],
  petVerified: false,
  petInfoSource: null,
  ...patch,
});

export const storeReview = (
  id: string,
  patch: Partial<ReviewResponse> = {},
): ReviewResponse => ({
  reviewId: id,
  nickname: `작성자${id}`,
  author: { userId: `u${id}`, nickname: `작성자${id}`, profileImageUrl: null },
  dogAllowed: true,
  dogSize: "SMALL_MEDIUM",
  photoUrl: null,
  thumbnailUrl: null,
  tags: [],
  content: `리뷰 내용 ${id}`,
  createdAt: CREATED_AT,
  mine: false,
  ...patch,
});

export const myReview = (id: string) => ({
  reviewId: id,
  storeId: "s1",
  storeName: `리뷰한 가게 ${id}`,
  type: "CAFE",
  dogAllowed: true,
  dogSize: "SMALL_MEDIUM",
  photoUrl: null,
  thumbnailUrl: null,
  createdAt: CREATED_AT,
});

export const profile = (patch: Partial<PublicProfile> = {}): PublicProfile => ({
  userId: "u1",
  nickname: "초코",
  profileImageUrl: null,
  relation: "NONE",
  canView: true,
  reviewCount: 1,
  stampCount: 1,
  friendRequestId: null,
  ...patch,
});

export const stamp = (id: string, patch: Record<string, unknown> = {}) => ({
  id,
  stampUrl: null,
  status: "READY",
  createdAt: CREATED_AT,
  hasDiary: false,
  commentCount: 0,
  likeCount: 0,
  ...patch,
});

export const stampDetail = (patch: Record<string, unknown> = {}) => ({
  id: "p1",
  storeId: "s1",
  reviewId: "r1",
  stampUrl: null,
  status: "READY",
  photoUrl: null,
  storeName: "멍멍카페",
  createdAt: CREATED_AT,
  diary: null,
  diaryUpdatedAt: null,
  commentCount: 0,
  likeCount: 0,
  ...patch,
});

export const comment = (
  id: string,
  patch: Partial<CommentResponse> = {},
): CommentResponse => ({
  commentId: id,
  author: { userId: `u${id}`, nickname: `댓글러${id}`, profileImageUrl: null },
  content: `댓글 ${id}`,
  createdAt: CREATED_AT,
  mine: false,
  deletable: false,
  ...patch,
});

const courseStore = (
  storeId: string,
  arrivalOrder: number,
): CourseStoreResponse => ({
  storeId,
  name: storeId === STARTING_POINT_ID ? "출발" : `가게 ${storeId}`,
  type: storeId === STARTING_POINT_ID ? null : "CAFE",
  lat: 37.5,
  lng: 127,
  address: null,
  arrivalOrder,
  status: null,
  reviewCount: 0,
  tags: [],
});

/** 더미 출발점과 가게들로 된 코스. startDistance는 출발점에서 첫 가게까지의 거리(m). */
export const course = (
  storeIds: string[],
  {
    startDistance = 100,
    ...patch
  }: Partial<CourseResponse> & {
    startDistance?: number;
  } = {},
): CourseResponse => ({
  id: "c1",
  title: "성수 산책",
  dogSize: "SMALL_MEDIUM",
  purposes: ["WALK"],
  duration: "HALF_DAY",
  totalDistance: 900,
  totalDuration: 50,
  walkPath: null,
  description: null,
  relaxed: false,
  stores: [STARTING_POINT_ID, ...storeIds].map(courseStore),
  legs: storeIds.map((_, index) => ({
    fromIndex: index,
    toIndex: index + 1,
    distance: index === 0 ? startDistance : 100,
    duration: 2,
  })),
  nearby: [],
  ...patch,
});

export const slice = <T>(items: T[], hasNext = false) => ({ items, hasNext });

export function signIn(access = "access-1", refresh = "refresh-1") {
  secureStorage.set(ACCESS_TOKEN_KEY, access);
  secureStorage.set(REFRESH_TOKEN_KEY, refresh);
}

export const tokens = () => ({
  access: secureStorage.get(ACCESS_TOKEN_KEY) ?? null,
  refresh: secureStorage.get(REFRESH_TOKEN_KEY) ?? null,
});

export const tokenReply = (access: string, refresh: string, body = {}) =>
  reply(
    { ...body, refreshToken: refresh },
    { authorization: `Bearer ${access}` },
  );

/** 지도·저장·마이 탭이 여는 조회를 모두 정상 응답으로 채운다. */
export function serveMainTabs() {
  on("GET /stores", reply([storeCard("s1"), storeCard("s2")]));
  on("GET /user/me", reply(me()));
  on("GET /user/me/passport", reply([]));
  on("GET /user/store", reply([]));
  on("GET /user/me/saved-courses", reply({ courses: [] }));
  on("GET /stores/s1", reply(storeDetail()));
  on("GET /stores/s1/reviews", reply([]));
}

/** 유효한 액세스 토큰이 아니면 401을 주도록 등록된 응답을 감싼다. */
export const needsToken =
  (valid: string, data: unknown) =>
  (call: { headers: Record<string, unknown> }) =>
    call.headers.Authorization === `Bearer ${valid}` ? reply(data) : fail(401);
