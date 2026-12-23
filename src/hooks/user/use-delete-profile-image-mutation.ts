import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { deleteProfileImage } from "@/api/user";

export function useDeleteProfileImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProfileImage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profiles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.store.allReviews() });
      return queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
    },
  });
}
