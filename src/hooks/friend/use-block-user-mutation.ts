import { useMutation, useQueryClient } from "@tanstack/react-query";

import { blockUser } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";

export function useBlockUserMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => blockUser(userId),
    // 응답을 받지 못해도 서버에서는 차단됐을 수 있어 실패해도 다시 조회한다.
    onSettled: (_data, error) => {
      // 성공했을 때 바로 조회하면 이전 화면으로 돌아가기 전에 404 안내가 보인다.
      queryClient.invalidateQueries({
        queryKey: queryKeys.user.profile(userId),
        refetchType: error ? "active" : "none",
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
