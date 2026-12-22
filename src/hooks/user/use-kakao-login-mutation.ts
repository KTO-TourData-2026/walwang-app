import { login as kakaoSdkLogin } from "@react-native-kakao/user";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { kakaoLogin } from "@/api/user";

export function useKakaoLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await kakaoSdkLogin();
      return kakaoLogin(token.accessToken);
    },
    onSuccess: (data) => {
      if (data.result === "LOGIN") {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.all });
      }
    },
  });
}
