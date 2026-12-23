import { useMutation, useQueryClient } from "@tanstack/react-query";

import { acceptFriendRequest } from "@/api/friend";
import { invalidateFriendQueries } from "@/hooks/friend/invalidate-friend-queries";

export function useAcceptFriendRequestMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => acceptFriendRequest(requestId),
    onSettled: () => invalidateFriendQueries(queryClient, userId),
  });
}
