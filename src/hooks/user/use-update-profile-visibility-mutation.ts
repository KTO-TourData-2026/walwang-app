import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { updateProfileVisibility } from "@/api/user";
import type { ProfileVisibility, UserSummary } from "@/types/user";

export function useUpdateProfileVisibilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visibility: ProfileVisibility) =>
      updateProfileVisibility(visibility),
    onSuccess: async (_data, visibility) => {
      // 변경 전에 시작된 조회가 늦게 끝나면 이전 값으로 덮으므로 취소하고 다시 조회한다.
      await queryClient.cancelQueries({ queryKey: queryKeys.user.me() });
      queryClient.setQueryData<UserSummary>(queryKeys.user.me(), (old) =>
        old ? { ...old, profileVisibility: visibility } : old,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profiles() });
    },
  });
}
