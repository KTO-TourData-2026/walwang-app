import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { deleteProfileImage } from "@/api/user";
import type { UserSummary } from "@/types/user";

export function useDeleteProfileImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProfileImage,
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.user.me() });
      queryClient.setQueryData<UserSummary>(queryKeys.user.me(), (old) =>
        old ? { ...old, profileImageUrl: null } : old,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profiles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.store.allReviews() });
    },
  });
}
