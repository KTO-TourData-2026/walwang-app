import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";

import { getFriendRequestsPage } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";
import type { FriendRequestBox } from "@/types/friend";

export function useFriendRequestsQuery(box: FriendRequestBox) {
  const queryClient = useQueryClient();
  return useInfiniteQuery({
    queryKey: queryKeys.user.friendRequests(box),
    queryFn: async ({ pageParam }) => {
      const page = await getFriendRequestsPage(box, pageParam);
      // 서버가 받은 요청을 확인 처리했으므로 마이 탭의 새 요청 표시를 갱신한다.
      if (box === "received" && pageParam === 0) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
      }
      return page;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasNext ? allPages.length : undefined,
    // 캐시만 보여주면 서버의 확인 시각이 갱신되지 않는다.
    staleTime: 0,
  });
}
