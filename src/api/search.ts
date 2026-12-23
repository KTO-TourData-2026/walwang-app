import { apiClient } from "@/api/client";
import { API_ENDPOINTS } from "@/api/endpoints";
import { toHashtags } from "@/api/mappers";
import type { Hashtag } from "@/constants/hashtags";
import type { SearchParseRequest, SearchParseResponse } from "@/types/search";

// 문장에서 해시태그를 찾는다. 422=태그 없음, 429=요청 과다, 503=AI 서버 장애.
export async function parseSearchQuery(query: string): Promise<Hashtag[]> {
  const body: SearchParseRequest = { query };
  const { data } = await apiClient.post<SearchParseResponse>(
    API_ENDPOINTS.search.parse,
    body,
  );
  return toHashtags((data.tags ?? []).map((tag) => tag.code));
}
