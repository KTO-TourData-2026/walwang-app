import { useQuery } from "@tanstack/react-query";

import { hasStatus } from "@/api/http-error";
import { getPublicPassportDetail } from "@/api/profile";
import { queryKeys } from "@/api/query-keys";

export function usePublicPassportDetailQuery(
  userId: string,
  passportId: string,
) {
  return useQuery({
    queryKey: queryKeys.user.profilePassportDetail(userId, passportId),
    queryFn: () => getPublicPassportDetail(userId, passportId),
    retry: (failureCount, error) =>
      !hasStatus(error, 403) && !hasStatus(error, 404) && failureCount < 1,
  });
}
