import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createComment } from "@/api/passport";
import { queryKeys } from "@/api/query-keys";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";

/** 목록은 갱신 필요 표시만 한다. 화면이 새 댓글이 있는 끝 페이지까지 직접 불러온다. */
export function useCreateCommentMutation(passportId: string) {
  const queryClient = useQueryClient();
  const { getKey, clearKey } = useIdempotencyKey();
  return useMutation({
    mutationFn: (content: string) =>
      createComment(passportId, content, getKey(content)),
    onSuccess: () => {
      clearKey();
      queryClient.invalidateQueries({
        queryKey: queryKeys.user.passportComments(passportId),
        refetchType: "none",
      });
    },
  });
}
