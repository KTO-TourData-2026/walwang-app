import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { searchStores } from "@/api/store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useMapArea } from "@/stores/map-area";

export type StoreSearchStatus = "searching" | "error" | "success";

/**
 * 가게명 검색. 마지막 지도 중심에서 가까운 순으로 받는다.
 * 입력을 디바운스하고, 빈 검색어면 호출하지 않는다.
 * 현재 검색어의 응답이 오기 전에는 이전 결과를 넘기지 않아, 다른 장소가 선택되는 것을 막는다.
 */
export function useStoreSearchQuery(keyword: string) {
  const center = useMapArea((state) => state.center);
  const trimmed = keyword.trim();
  const debounced = useDebouncedValue(trimmed, 300);

  const { data, isError, error, refetch } = useQuery({
    queryKey: queryKeys.store.search(debounced, center),
    queryFn: () => searchStores(debounced, center),
    enabled: debounced.length > 0,
  });

  const current = trimmed === debounced ? data : undefined;
  let status: StoreSearchStatus = "searching";
  if (current) {
    status = "success";
  } else if (trimmed === debounced && isError) {
    status = "error";
  }

  return { results: current ?? [], status, error, refetch };
}
