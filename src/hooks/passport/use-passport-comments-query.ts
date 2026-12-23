import { useInfiniteQuery } from "@tanstack/react-query";

import { hasStatus } from "@/api/http-error";
import { getCommentsPage } from "@/api/passport";
import { queryKeys } from "@/api/query-keys";

export function usePassportCommentsQuery(passportId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: queryKeys.user.passportComments(passportId),
    queryFn: ({ pageParam }) => getCommentsPage(passportId, pageParam),
    enabled,
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasNext ? allPages.length : undefined,
    retry: (failureCount, error) =>
      !hasStatus(error, 403) && !hasStatus(error, 404) && failureCount < 1,
  });
}
