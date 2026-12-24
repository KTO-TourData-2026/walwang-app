import { login as kakaoSdkLogin } from "@react-native-kakao/user";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { linkKakao } from "@/api/user";

export function useLinkKakaoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await kakaoSdkLogin();
      await linkKakao(token.accessToken);
    },
    // 이미 연동된 상태(409)였어도 화면을 서버 상태에 맞춘다.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
    },
  });
}
