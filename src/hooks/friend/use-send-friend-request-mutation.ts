import { useMutation, useQueryClient } from "@tanstack/react-query";

import { sendFriendRequest } from "@/api/friend";
import { invalidateFriendQueries } from "@/hooks/friend/invalidate-friend-queries";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";

export function useSendFriendRequestMutation(userId: string) {
  const queryClient = useQueryClient();
  const { getKey, clearKey } = useIdempotencyKey();
  return useMutation({
    mutationFn: () => sendFriendRequest(userId, getKey(userId)),
    onSuccess: clearKey,
    // 이미 처리된 요청(409)이어도 화면을 서버 상태에 맞춘다.
    onSettled: () => invalidateFriendQueries(queryClient, userId),
  });
}
