// 자연어 검색 API 스펙(swagger `/v3/api-docs` 기준).

/** `POST /search/parse` 요청 바디. query는 최대 100자. */
export interface SearchParseRequest {
  query: string;
}

/** `POST /search/parse` 응답. 크기·목적·시간은 오지 않고 태그만 온다. */
export interface SearchParseResponse {
  tags: { code: string; name: string }[];
}
