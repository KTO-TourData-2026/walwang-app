import { useInfiniteQuery } from "@tanstack/react-query";

import { getPublicReviewsPage } from "@/api/profile";
import { queryKeys } from "@/api/query-keys";

export function usePublicReviewsQuery(userId: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.user.profileReviews(userId),
    queryFn: ({ pageParam }) => getPublicReviewsPage(userId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasNext ? allPages.length : undefined,
  });
}
