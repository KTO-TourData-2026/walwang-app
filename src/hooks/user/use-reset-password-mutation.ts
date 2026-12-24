import { useMutation } from "@tanstack/react-query";

import { resetPassword } from "@/api/user";

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPassword });
}
