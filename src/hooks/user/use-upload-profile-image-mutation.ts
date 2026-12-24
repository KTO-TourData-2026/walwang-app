import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { uploadProfileImage } from "@/api/user";

export function useUploadProfileImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (uri: string) => uploadProfileImage(uri),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profiles() });
      queryClient.invalidateQueries({ queryKey: queryKeys.store.allReviews() });
      // 새 사진을 받을 때까지 로딩을 유지하려고 반환한다.
      return queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
    },
  });
}
