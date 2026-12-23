import { apiClient } from "@/api/client";
import { API_ENDPOINTS } from "@/api/endpoints";
import { mapMyReview } from "@/api/review";
import { mapPassportDetail, mapPassportSummary } from "@/api/user";
import type {
  PublicPassportDetailResponse,
  PublicPassportSliceResponse,
  PublicPassportStamp,
  PublicProfile,
  PublicReviewSliceResponse,
  SliceResponse,
} from "@/types/profile";
import type { MyReview } from "@/types/review";
import type { PassportSummary } from "@/types/user";

// 없는 회원과 차단 관계는 모두 404다.
export async function getPublicProfile(userId: string): Promise<PublicProfile> {
  const { data } = await apiClient.get<PublicProfile>(
    API_ENDPOINTS.profile.detail(userId),
  );
  return {
    ...data,
    userId: String(data.userId),
    profileImageUrl: data.profileImageUrl ?? null,
    friendRequestId: data.friendRequestId ?? null,
  };
}

export async function getPublicReviewsPage(
  userId: string,
  page = 0,
  size = 20,
): Promise<SliceResponse<MyReview>> {
  const { data } = await apiClient.get<PublicReviewSliceResponse>(
    API_ENDPOINTS.profile.reviews(userId),
    { params: { page, size } },
  );
  return {
    items: data.items.map((item) => mapMyReview({ ...item, photoUrl: null })),
    hasNext: data.hasNext,
  };
}

// 공개 범위 밖이면 403.
export async function getPublicPassportPage(
  userId: string,
  page = 0,
  size = 10,
): Promise<SliceResponse<PassportSummary>> {
  const { data } = await apiClient.get<PublicPassportSliceResponse>(
    API_ENDPOINTS.profile.passport(userId),
    { params: { page, size } },
  );
  return { items: data.items.map(mapPassportSummary), hasNext: data.hasNext };
}

// 공개 범위 밖이면 403, 없는 도장·차단 관계는 404.
export async function getPublicPassportDetail(
  userId: string,
  passportId: string,
): Promise<PublicPassportStamp> {
  const { data } = await apiClient.get<PublicPassportDetailResponse>(
    API_ENDPOINTS.profile.passportDetail(userId, passportId),
  );
  return { ...mapPassportDetail(data), liked: data.liked };
}
