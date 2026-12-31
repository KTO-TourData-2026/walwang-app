import { useMutation, useQueryClient } from "@tanstack/react-query";

import { likePassport, unlikePassport } from "@/api/passport";
import { queryKeys } from "@/api/query-keys";
import type { PublicPassportStamp } from "@/types/profile";

export function useToggleLikeMutation(userId: string, passportId: string) {
  const queryClient = useQueryClient();
  const detailKey = queryKeys.user.profilePassportDetail(userId, passportId);

  return useMutation({
    mutationFn: (nextLiked: boolean) =>
      nextLiked ? likePassport(passportId) : unlikePassport(passportId),
    onMutate: async (nextLiked) => {
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previous = queryClient.getQueryData<PublicPassportStamp>(detailKey);
      queryClient.setQueryData<PublicPassportStamp>(detailKey, (old) =>
        old && old.liked !== nextLiked
          ? {
              ...old,
              liked: nextLiked,
              likeCount: Math.max(0, old.likeCount + (nextLiked ? 1 : -1)),
            }
          : old,
      );
      return { previous };
    },
    onError: (_error, _nextLiked, context) => {
      queryClient.setQueryData(detailKey, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: detailKey });
    },
  });
}
