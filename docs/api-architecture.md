# API 아키텍처 가이드

백엔드 연동 공통 규약. 화면을 붙일 때 이 패턴을 따른다. 데이터는 목(`src/mocks`)에서 시작해
**목 호출 → 훅 교체 → 목 삭제** 순으로 연동한다.

## 폴더 구조

```
src/api/
  client.ts        axios 인스턴스 + 토큰 인터셉터(요청) + 에러 정규화(응답)
  endpoints.ts     도메인별 엔드포인트 상수 · path 함수
  query-client.ts  React Query 전역 QueryClient (app/_layout에서 주입)
  query-keys.ts    도메인별 쿼리 키 팩토리
  http-error.ts    공통 ApiHttpError + axios 에러 정규화 + 사용자용 문구(toUserMessage)
  mappers.ts       여러 도메인이 함께 쓰는 값 변환(mapCategory · toSizeKey · toServerSize)
  user.ts          도메인별 단일 호출 함수(예시) — store/review/course는 이 파일을 본떠 추가
src/types/         Request/Response 타입(백엔드 합의 스펙) — api 함수가 재사용
src/hooks/<domain>/  화면 단 react-query 훅(useXxxQuery / useXxxMutation)
                   호출하는 API 파일과 같은 이름의 폴더(user · friend · store · review · course)
src/mocks/         연동되면 도메인별로 삭제
```

레이어: **컴포넌트 → 훅(`src/hooks/<domain>`) → 도메인 함수(`src/api/<domain>.ts`) → `apiClient`**.
컴포넌트는 `apiClient`를 직접 부르지 않는다.

## 요청/응답 흐름

1. 도메인 함수가 `apiClient` + `API_ENDPOINTS`로 호출한다.
2. 서버 원본(snake_case/enum)을 **함수 경계에서 앱 타입(camelCase)으로 매핑**해 반환한다.
3. 훅이 `queryKeys`로 캐시하고, 컴포넌트는 훅만 쓴다.

## 인증

- **회원가입(이메일 인증)**: `POST /user/email-verification/send`(바디 `{ email }`, 코드 발송) → `POST /user/email-verification/confirm`(바디 `{ email, code }` → `{ verificationToken }`) → `POST /user/signUp`에 `verificationToken` 동봉(필수). 이메일 중복 확인 전용 API(`/user/check-email`)는 폐기됐다 — 중복은 발송 단계의 에러로 받는다.
- **access token**: 요청 인터셉터가 SecureStore에서 읽어 `Authorization: Bearer`로 자동 주입.
- **로그인**: access는 응답 **헤더**(`Authorization`), refresh는 **바디**로 온다 → `setAccessToken` / `setRefreshToken`.
- **로그아웃/탈퇴**: `clearTokens()`로 둘 다 삭제. 로그아웃은 바디에 `refreshToken` 동봉.
- **401 재발급**: `POST /user/reissue`(바디 `{ refreshToken }`)로 access 재발급 후 원 요청 1회 재시도(`client.ts` 응답 인터셉터, single-flight). 새 access=응답 헤더·새 refresh=바디(14일 슬라이딩).
  - 재발급이 401로 거절되거나 refresh가 없으면 세션 만료다. `clearTokens()` 후 `setOnSessionExpired`로 등록한 처리(`app/_layout.tsx`)가 쌓인 화면과 캐시를 비우고 로그인 화면으로 보낸다. 요청은 `SessionExpiredError`로 실패하며, 화면은 이 에러에 따로 알림을 띄우지 않는다.
  - 네트워크 오류·5xx로 실패하면 토큰을 유지하고 그 에러를 던진다.
  - 로그아웃은 인터셉터가 재시도하지 않는다. `logout()`이 재발급 후 새 refresh로 다시 요청한다.

## 에러 처리

- 모든 응답 에러는 응답 인터셉터에서 `ApiHttpError`(`status` · `message` · `data`)로 정규화된다.
- 응답을 받지 못하면 `NetworkError`, 세션 만료면 `SessionExpiredError`다(둘 다 `ApiHttpError`의 하위 타입).
- 화면/훅은 `hasStatus(error, 409)`처럼 상태코드로 분기한다. 서버 메시지는 `message`에 담김.
- Alert 등에 보여줄 문구는 `toUserMessage(error)`로 만든다. 4xx는 서버 메시지, 5xx와 네트워크 오류는 앱에서 정한 문구를 쓴다.
  - 기능마다 다르게 안내할 상태 코드(429·409 등)는 두 번째 인자로 넘긴다: `toUserMessage(error, { 429: "..." })`.
- 토스트는 `showErrorToast(error, "저장하지 못했어요.", { 429: "..." })`(`utils/error-toast.ts`)로 띄운다. 세션 만료면 띄우지 않는다.

## 중복 요청 방지

- `POST /reviews` · `POST /courses` · `POST /passports/{id}/comments` · `POST /friends/requests`에는 `Idempotency-Key` 헤더를 보낸다. 뮤테이션 훅이 `useIdempotencyKey()`로 키를 만들어 API 함수에 넘긴다.
- 서버는 회원별로 같은 키의 첫 성공 응답을 24시간 보관해 그대로 돌려준다. 실패 응답은 보관하지 않고, 처리 중에 같은 키가 다시 오면 409다.
- 실패한 뒤 같은 내용을 다시 보내면 같은 키를 쓴다. 내용이 바뀌거나 성공하면 새 키를 만든다.
  - 리뷰 등록·코스 저장은 화면을 나갔다 와도 키를 유지하고(`useIdempotencyKey("review")`), 리뷰·코스를 삭제하면 버린다. 앱을 다시 켜면 유지되지 않는다.
- 사진을 올리는 `POST /reviews` · `POST /reviews/receipt-verify`는 제한 시간이 30초다(기본 10초).

## 쿼리 키 · 캐시

- 키는 `queryKeys.<domain>....`만 사용(문자열 배열 직접 작성 금지).
- 무효화는 계층으로: `invalidateQueries({ queryKey: queryKeys.user.all })`.
- 기본 `staleTime` 60s · `retry` 1회, 네트워크 오류·5xx만 (`query-client.ts`). 도메인별로 필요하면 훅에서 개별 조정.

## 지도·검색 조회 범위

- 마지막 지도 중심과 반경은 `stores/map-area.ts`에 둔다. 핀 조회와 가게 검색(지도·코스 출발지)이 함께 쓴다.
- `GET /stores`는 `lat`·`lng` 필수, `radius` 최대 5000m, `limit` 최대 300이다. 범위를 벗어나면 400.
  - 중심은 약 200m, 반경은 500m 단위로 맞춰 조금 움직였을 때는 다시 조회하지 않는다.
- `GET /stores/search`는 `lat`·`lng`를 모두 보내면 가까운 순, 보내지 않으면 이름순이다. 하나만 보내면 400. 최대 50개.
- `GET /user/store`는 `page`·`size`로 나눠 오므로 `getSavedStores()`가 마지막 페이지까지 받는다.

## 매핑 규칙 (프론트 기준 — 서버 불일치는 경계에서 흡수)

- 두 도메인 이상이 쓰는 변환은 `mappers.ts`에, 한 도메인만 쓰는 변환은 `<domain>.ts`에 둔다.
- snake_case → camelCase (`store_name→name`, `review_count→reviewCount`, `totalDuration→totalTime`, `courseId→id`)
- enum: `LARGE/SMALL_MEDIUM → large/smallMedium`, `PARK/CAFE/… → park/cafe/…`
- 좌표: `geog { lat, lng } → { latitude, longitude }`
- 상태: 서버 5단계(`*_LIKELY` 포함) → 앱 3단계(가능/불가/미확인)로 접기
- 파일 업로드: RN `FormData`에 `{ uri, name, type }` append (웹 `File` 아님)

## 연동 순서 (도메인마다)

1. `endpoints.ts`에 경로 추가(필요 시).
2. `src/types`에 Request/Response 타입 확인·보강.
3. `src/api/<domain>.ts`에 단일 호출 함수 + 매핑 작성.
4. `queryKeys`에 키 추가 → `src/hooks/<domain>/`에 훅 작성.
5. 화면의 목 호출을 훅으로 교체 → 해당 `src/mocks` 파일 삭제.

## ✅ 백엔드 확인 완료 (#19)

#19에서 요청했던 항목은 swagger(`/v3/api-docs`) 기준 모두 반영됨. 프론트는 경계에서 camelCase·enum만 매핑한다.

- ✅ `GET /user/me/reviews` — `storeName`·`type` 포함, `page/size`
- ✅ `GET /user/store` — `address` 포함
- ✅ `GET /user/me` — `stampCount` 포함
- ✅ 여권 preview(`GET /user/me/passport`) — 정상 배열(`id`·`stampUrl`·`status`·`createdAt`)
- ✅ 토큰 재발급 `POST /user/reissue`
- ✅ 코스 삭제 `DELETE /courses/{courseId}` (기존 `/course/{courseId}`는 구버전 앱용으로 당분간 유지)
- ✅ 상태 등급 — 서버 3단계(`POSSIBLE`/`IMPOSSIBLE`/`UNKNOWN`) → 앱 `allowed`/`denied`/`unknown`과 1:1(이름만 매핑, 5→3 접기 불필요)
