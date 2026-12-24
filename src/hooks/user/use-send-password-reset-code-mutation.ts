import { useMutation } from "@tanstack/react-query";

import { sendPasswordResetCode } from "@/api/user";

export function useSendPasswordResetCodeMutation() {
  return useMutation({ mutationFn: sendPasswordResetCode });
}
