import { useMutation, useQueryClient } from "@tanstack/react-query";

import { blockUser } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";

export function useBlockUserMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => blockUser(userId),
    onSuccess: () => {
      // 바로 조회하면 이전 화면으로 돌아가기 전에 404 안내가 보이므로 다음 진입 때 조회한다.
      queryClient.invalidateQueries({
        queryKey: queryKeys.user.profile(userId),
        refetchType: "none",
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.friends() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.user.allFriendRequests(),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.blocks() });
      queryClient.invalidateQueries({ queryKey: queryKeys.store.allReviews() });
    },
  });
}
