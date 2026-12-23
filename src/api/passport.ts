import { apiClient, idempotencyHeader } from "@/api/client";
import { API_ENDPOINTS } from "@/api/endpoints";
import type { CommentResponse, PassportComment } from "@/types/passport";
import type { SliceResponse } from "@/types/profile";

// 좋아요·취소 모두 여러 번 보내도 결과가 같고, 응답 바디가 없다.
export async function likePassport(passportId: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.passport.likes(passportId));
}

export async function unlikePassport(passportId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.passport.likes(passportId));
}

// 오래된 순으로 온다.
export async function getCommentsPage(
  passportId: string,
  page = 0,
  size = 20,
): Promise<SliceResponse<PassportComment>> {
  const { data } = await apiClient.get<SliceResponse<CommentResponse>>(
    API_ENDPOINTS.passport.comments(passportId),
    { params: { page, size } },
  );
  return {
    items: data.items.map(({ commentId, author, ...rest }) => ({
      ...rest,
      id: String(commentId),
      author: {
        userId: String(author.userId),
        nickname: author.nickname,
        profileImageUrl: author.profileImageUrl ?? null,
      },
    })),
    hasNext: data.hasNext,
  };
}

export async function createComment(
  passportId: string,
  content: string,
  idempotencyKey: string,
): Promise<void> {
  await apiClient.post(
    API_ENDPOINTS.passport.comments(passportId),
    { content },
    { headers: idempotencyHeader(idempotencyKey) },
  );
}

export async function deleteComment(commentId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.passport.comment(commentId));
}

export async function reportComment(
  commentId: string,
  reason: string,
): Promise<void> {
  await apiClient.post(API_ENDPOINTS.passport.commentReports(commentId), {
    reason,
  });
}
