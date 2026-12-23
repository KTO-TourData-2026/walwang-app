import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { saveDiary } from "@/api/user";
import type { PassportStamp } from "@/types/user";

export function useSaveDiaryMutation(passportId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => saveDiary(passportId, content),
    onSuccess: async (_data, content) => {
      const detailKey = queryKeys.user.passportDetail(passportId);
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData<PassportStamp>(detailKey, (old) =>
        old ? { ...old, diary: content } : old,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.user.passport() });
      // 내 프로필(S-21)로 연 여권도 같은 일기를 보여준다.
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profiles() });
    },
  });
}
