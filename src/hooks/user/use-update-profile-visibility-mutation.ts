import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { updateProfileVisibility } from "@/api/user";
import type { ProfileVisibility, UserSummary } from "@/types/user";

export function useUpdateProfileVisibilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visibility: ProfileVisibility) =>
      updateProfileVisibility(visibility),
    onSuccess: (_data, visibility) => {
      queryClient.setQueryData<UserSummary>(queryKeys.user.me(), (old) =>
        old ? { ...old, profileVisibility: visibility } : old,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profiles() });
    },
  });
}
