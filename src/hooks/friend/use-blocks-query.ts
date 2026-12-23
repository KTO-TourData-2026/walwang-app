import { useInfiniteQuery } from "@tanstack/react-query";

import { getBlocksPage } from "@/api/friend";
import { queryKeys } from "@/api/query-keys";

export function useBlocksQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.user.blocks(),
    queryFn: ({ pageParam }) => getBlocksPage(pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasNext ? allPages.length : undefined,
  });
}
