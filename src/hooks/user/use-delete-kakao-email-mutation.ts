import { refreshToken, revokeScopes } from "@react-native-kakao/user";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiHttpError } from "@/api/http-error";
import { queryKeys } from "@/api/query-keys";
import { kakaoLogin } from "@/api/user";

// 이메일 삭제 API는 없다. 동의를 철회하고 다시 로그인하면 서버가 저장된 이메일을 지운다.
// SDK unlink는 회원 탈퇴로 처리되므로 쓰면 안 된다.
export function useDeleteKakaoEmailMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await revokeScopes(["account_email"]);
      // getAccessToken은 토큰 문자열을 주지 않아 refreshToken으로 새 토큰을 받는다.
      const token = await refreshToken();
      const result = await kakaoLogin(token.accessToken);
      if (result.result !== "LOGIN") {
        throw new ApiHttpError(0, "카카오 회원 정보를 찾지 못했어요.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() });
    },
  });
}
