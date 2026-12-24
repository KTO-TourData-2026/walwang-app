import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";

// 목록이 갱신될 때까지 버튼을 막아 두려고 Promise를 반환한다.
export function invalidateFriendQueries(
  queryClient: QueryClient,
  userId: string,
) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
  // 친구 공개 여권은 친구 관계에 따라 볼 수 있는지가 달라진다.
  void queryClient.invalidateQueries({
    queryKey: queryKeys.user.profilePassport(userId),
  });
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.user.friends() }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.user.allFriendRequests(),
    }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.user.profile(userId),
      exact: true,
    }),
  ]);
}
