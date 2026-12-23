import { useMutation, useQueryClient } from "@tanstack/react-query";

import { findUserByFriendCode } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";

export function useFindFriendCodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (friendCode: string) => findUserByFriendCode(friendCode),
    // 더 오래된 프로필 캐시가 방금 조회한 관계를 덮지 않게 한다.
    onSuccess: (user) =>
      queryClient.removeQueries({
        queryKey: queryKeys.user.profile(user.userId),
        exact: true,
      }),
  });
}
