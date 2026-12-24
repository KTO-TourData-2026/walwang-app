import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { unlinkKakao } from "@/api/user";

export function useUnlinkKakaoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: unlinkKakao,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
    },
  });
}
