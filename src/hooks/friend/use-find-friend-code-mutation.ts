import { useMutation } from "@tanstack/react-query";

import { findUserByFriendCode } from "@/api/friend";

export function useFindFriendCodeMutation() {
  return useMutation({
    mutationFn: (friendCode: string) => findUserByFriendCode(friendCode),
  });
}
