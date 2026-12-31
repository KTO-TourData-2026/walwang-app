import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/api/query-keys";
import { getStores, type StoresQueryParams } from "@/api/store";

// 지도를 옮겨 다시 조회하는 동안에는 기존 핀을 유지한다.
export function useStoresQuery(params: StoresQueryParams) {
  return useQuery({
    queryKey: queryKeys.store.list(params),
    queryFn: () => getStores(params),
    placeholderData: keepPreviousData,
  });
}
