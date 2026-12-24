import type { MyReviewResponse } from "@/types/review";
import type {
  PassportDetailResponse,
  PassportStamp,
  PassportSummaryResponse,
} from "@/types/user";

export type UserRelation = "ME" | "FRIEND" | "REQUESTED" | "RECEIVED" | "NONE";

export interface SliceResponse<T> {
  items: T[];
  hasNext: boolean;
}

export interface PublicProfile {
  userId: string;
  nickname: string;
  profileImageUrl: string | null;
  relation: UserRelation;
  /** 여권을 볼 수 있는지만 뜻한다. 리뷰 수·도장 수·리뷰 목록은 항상 공개. */
  canView: boolean;
  reviewCount: number;
  stampCount: number;
  friendRequestId: string | null;
}

// 내 리뷰 응답과 달리 photoUrl이 없다.
export type PublicReviewResponse = Omit<MyReviewResponse, "photoUrl">;

export type PublicReviewSliceResponse = SliceResponse<PublicReviewResponse>;
export type PublicPassportSliceResponse =
  SliceResponse<PassportSummaryResponse>;

export type PublicPassportDetailResponse = Omit<
  PassportDetailResponse,
  "reviewId" | "diaryUpdatedAt"
> & { liked: boolean };

export type PublicPassportStamp = PassportStamp & { liked: boolean };
