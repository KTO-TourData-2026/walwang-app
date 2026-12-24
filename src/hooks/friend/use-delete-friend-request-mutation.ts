import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteFriendRequest } from "@/api/friend";
import { invalidateFriendQueries } from "@/hooks/friend/invalidate-friend-queries";

export function useDeleteFriendRequestMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => deleteFriendRequest(requestId),
    onSettled: () => invalidateFriendQueries(queryClient, userId),
  });
}
