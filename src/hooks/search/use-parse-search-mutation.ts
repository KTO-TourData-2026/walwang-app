import { useMutation } from "@tanstack/react-query";

import { parseSearchQuery } from "@/api/search";

// 입력 문장이 캐시에 남지 않게 gcTime을 0으로 둔다(처리방침: 검색 문장 미보관).
export function useParseSearchMutation() {
  return useMutation({
    mutationFn: (query: string) => parseSearchQuery(query),
    gcTime: 0,
  });
}
