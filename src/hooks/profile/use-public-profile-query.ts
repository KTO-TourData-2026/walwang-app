import { useQuery } from "@tanstack/react-query";

import { getPublicProfile } from "@/api/profile";
import { queryKeys } from "@/api/query-keys";

export function usePublicProfileQuery(userId: string) {
  return useQuery({
    queryKey: queryKeys.user.profile(userId),
    queryFn: () => getPublicProfile(userId),
  });
}
