import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteComment } from "@/api/passport";
import { queryKeys } from "@/api/query-keys";

export function useDeleteCommentMutation(passportId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => deleteComment(commentId),
    // 이미 삭제된 댓글(404)이어도 목록을 다시 맞춘다.
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.user.passportComments(passportId),
      });
    },
  });
}
