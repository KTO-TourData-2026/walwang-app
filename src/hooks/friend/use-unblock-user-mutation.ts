import { useMutation, useQueryClient } from "@tanstack/react-query";

import { unblockUser } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";

export function useUnblockUserMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unblockUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.user.profile(userId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.store.allReviews() });
      return queryClient.invalidateQueries({
        queryKey: queryKeys.user.blocks(),
      });
    },
  });
}
