import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteFriend } from "@/api/friend";
import { invalidateFriendQueries } from "@/hooks/friend/invalidate-friend-queries";

export function useDeleteFriendMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteFriend(userId),
    onSettled: () => invalidateFriendQueries(queryClient, userId),
  });
}
