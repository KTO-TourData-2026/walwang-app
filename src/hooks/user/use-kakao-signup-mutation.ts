import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { kakaoSignUp } from "@/api/user";

export function useKakaoSignUpMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: kakaoSignUp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.all });
    },
  });
}
