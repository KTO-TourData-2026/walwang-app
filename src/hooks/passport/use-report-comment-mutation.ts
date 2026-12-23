import { useMutation } from "@tanstack/react-query";

import { reportComment } from "@/api/passport";

type ReportCommentVariables = {
  commentId: string;
  reason: string;
};

export function useReportCommentMutation() {
  return useMutation({
    mutationFn: ({ commentId, reason }: ReportCommentVariables) =>
      reportComment(commentId, reason),
  });
}
