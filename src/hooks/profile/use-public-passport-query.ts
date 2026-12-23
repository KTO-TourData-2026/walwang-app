import { useInfiniteQuery } from "@tanstack/react-query";

import { hasStatus } from "@/api/http-error";
import { getPublicPassportPage } from "@/api/profile";
import { queryKeys } from "@/api/query-keys";

export function usePublicPassportQuery(userId: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.user.profilePassport(userId),
    queryFn: ({ pageParam }) => getPublicPassportPage(userId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasNext ? allPages.length : undefined,
    retry: (failureCount, error) => !hasStatus(error, 403) && failureCount < 1,
  });
}
