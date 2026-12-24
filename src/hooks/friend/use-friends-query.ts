import { useInfiniteQuery } from "@tanstack/react-query";

import { getFriendsPage } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";

export function useFriendsQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.user.friends(),
    queryFn: ({ pageParam }) => getFriendsPage(pageParam),
    initialPageParam: 0,
    staleTime: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasNext ? allPages.length : undefined,
  });
}
