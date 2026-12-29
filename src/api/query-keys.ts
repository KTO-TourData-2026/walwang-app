// 도메인별 React Query 키 팩토리. 무효화(invalidate) 범위를 계층으로 잡을 수 있게 한다.
// 예: queryClient.invalidateQueries({ queryKey: queryKeys.user.all })

import type { CourseRecommendRequest } from "@/types/course";
import type { FriendRequestBox } from "@/types/friend";

type StoreListParams = {
  lat: number;
  lng: number;
  radius: number;
};

export const queryKeys = {
  user: {
    all: ["user"] as const,
    me: () => ["user", "me"] as const,
    savedStores: () => ["user", "savedStores"] as const,
    savedCourses: () => ["user", "savedCourses"] as const,
    passport: () => ["user", "passport"] as const,
    passportDetail: (id: string) => ["user", "passport", "detail", id] as const,
    // 친구 상태가 로그인한 사람마다 달라, 로그아웃 때 함께 지워지도록 user 아래에 둔다.
    profiles: () => ["user", "profile"] as const,
    profile: (id: string) => ["user", "profile", id] as const,
    profileReviews: (id: string) => ["user", "profile", id, "reviews"] as const,
    profilePassport: (id: string) =>
      ["user", "profile", id, "passport"] as const,
    friends: () => ["user", "friends"] as const,
    allFriendRequests: () => ["user", "friendRequests"] as const,
    friendRequests: (box: FriendRequestBox) =>
      ["user", "friendRequests", box] as const,
    blocks: () => ["user", "blocks"] as const,
    profilePassportDetail: (id: string, passportId: string) =>
      ["user", "profile", id, "passport", "detail", passportId] as const,
    passportComments: (passportId: string) =>
      ["user", "passportComments", passportId] as const,
    myReviews: (page?: number) => ["user", "reviews", page] as const,
  },
  store: {
    all: ["store"] as const,
    list: (params: StoreListParams) => ["store", "list", params] as const,
    search: (keyword: string, center: { lat: number; lng: number }) =>
      ["store", "search", keyword, center] as const,
    detail: (id: string) => ["store", "detail", id] as const,
    allReviews: () => ["store", "reviews"] as const,
    reviews: (id: string, page?: number) =>
      ["store", "reviews", id, page] as const,
    alternatives: (id: string, size: string) =>
      ["store", "alternatives", id, size] as const,
  },
  course: {
    all: ["course"] as const,
    recommend: (request: CourseRecommendRequest) =>
      ["course", "recommend", request] as const,
    detail: (id: string) => ["course", "detail", id] as const,
  },
  tags: () => ["tags"] as const,
} as const;
