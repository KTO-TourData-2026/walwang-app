# HTTP 상태 코드·에러 처리 개선점

_작성: 2026-11-15_

> **상태: 해결** (2026-12-24, `fix/session-expired`, [이슈 #94](https://github.com/KTO-TourData-2026/walwang-app/issues/94))
>
> 1~9번을 모두 고쳤다. 제안과 다르게 고친 부분은 다음과 같다.
>
> - **1번**: 백엔드 명세에서 재발급 거절이 401로 확인돼 401일 때만 토큰을 지운다. 재발급이 네트워크 오류·5xx로 실패하면 원래 401 대신 그 실패를 화면에 전달한다.
> - **5번**: 명세상 현재 비밀번호 불일치는 400, 401은 로그인 필요라 화면의 401 분기를 지웠다.
> - **6번**: 4xx만 제외하지 않고, 네트워크 오류와 5xx만 재시도한다. 훅에 따로 있던 403·404 재시도 조건은 필요 없어져 지웠다.
> - **8번**: 응답이 없는 경우를 `NetworkError`로 나눴다. 앱이 직접 만든 `status 0` 오류는 원래 문구를 그대로 보여준다.
>
> 작업하면서 아래 문제도 함께 고쳤다.
>
> - **뒤로가기**: 2번 제안의 `router.replace`만으로는 가게 상세 등에서 만료됐을 때 이전 화면이 남는다. `router.dismissAll()`로 쌓인 화면을 먼저 닫는다.
> - **로그아웃과 만료 처리 중복**: 로그아웃 중에는 만료 안내와 화면 이동을 하지 않는다. 액세스 토큰이 만료된 상태면 재발급한 새 리프레시 토큰으로 로그아웃을 요청한다.
> - **만료 뒤 실패 알림**: 만료를 `SessionExpiredError`로 구분해, 프로필 편집·탈퇴의 실패 알림이 로그인 화면 위에 뜨지 않게 했다.
> - **프로필 수정 응답의 새 액세스 토큰**: 리프레시 토큰만 저장하던 것을 액세스 토큰도 저장하게 했다.
>
> 아래 본문은 작업 전에 작성한 기록이라 그대로 둔다.

HTTP 상태 코드를 공부하면서 `src/api`와 화면의 에러 처리 코드를 읽고 찾은 개선점이다. 나중에 검토하고 실제로 고치기 위한 메모다.

- **확인 수준**: 전부 코드를 읽고 판단했다. 에뮬레이터에서 재현해 본 항목은 없다. 각 항목의 "확인 방법"으로 먼저 재현한 뒤 고친다.
- **줄 번호**: 작성 시점(v1.3.0, `552c88f`) 기준이다. 코드가 바뀌면 어긋나므로 함수 이름도 같이 적었다.

## 요약

| #   | 항목                                             | 사용자 영향                           | 우선순위 |
| --- | ------------------------------------------------ | ------------------------------------- | -------- |
| 1   | 재발급 실패 시 원인과 관계없이 토큰 삭제         | 네트워크가 잠깐 끊겨도 로그아웃됨     | 높음     |
| 2   | 세션 만료 후 로그인 화면으로 보내는 처리 없음    | 만료 뒤 화면에 남아 요청이 계속 실패  | 높음     |
| 3   | 네트워크 오류·5xx 메시지가 그대로 노출           | Alert에 영어·서버 내부 메시지가 보임  | 높음     |
| 4   | 재발급 요청에 타임아웃 없음                      | 재발급이 멈추면 대기 중인 요청도 멈춤 | 중간     |
| 5   | 비밀번호 변경의 401이 재발급을 거침              | 불필요한 재발급·재요청 1회            | 중간     |
| 6   | 조회 재시도가 상태 코드를 구분하지 않음          | 4xx도 한 번 더 요청해 에러 표시 지연  | 중간     |
| 7   | `refreshPromise` 정리가 세 군데 흩어져 있음      | 없음(유지보수성)                      | 낮음     |
| 8   | `status 0`이 서로 다른 두 상황에 쓰임            | 없음(3번을 고칠 때 걸림)              | 낮음     |
| 9   | `error instanceof ApiHttpError && ...` 분기 반복 | 없음(유지보수성)                      | 낮음     |

1~3번은 사용자가 직접 겪는 문제다. 1번과 2번은 같은 코드(응답 인터셉터의 `catch`)를 고치므로 한 번에 작업한다.

## 1. 재발급 실패 시 원인과 관계없이 토큰을 지운다

**위치**: [src/api/client.ts:111-122](../../src/api/client.ts) 응답 인터셉터

```ts
try {
  refreshPromise = refreshPromise ?? reissueTokens();
  await refreshPromise;
  refreshPromise = null;
  return apiClient(config);
} catch {
  refreshPromise = null;
  await clearTokens();
}
```

**문제**: `catch`가 `reissueTokens()`의 모든 실패를 똑같이 취급한다. 실패 원인은 세 가지로 나뉘는데 지금은 전부 토큰을 지운다.

| 재발급 실패 원인                       | 올바른 처리                          |
| -------------------------------------- | ------------------------------------ |
| 리프레시 토큰이 만료·무효(서버가 거절) | 토큰 삭제, 로그인 화면으로           |
| 네트워크 끊김·타임아웃(응답 없음)      | 토큰 유지. 연결이 돌아오면 다시 시도 |
| 서버 5xx                               | 토큰 유지. 서버가 복구되면 다시 시도 |

액세스 토큰이 만료된 시점에 네트워크가 잠깐 끊기면 멀쩡한 리프레시 토큰까지 지워져 로그아웃된다.

**개선 방향**: 재발급 API가 응답으로 거절했을 때만 토큰을 지운다.

```ts
} catch (reissueError) {
  // reissueTokens는 raw axios를 쓰므로 여기서는 AxiosError다.
  const reissueStatus = axios.isAxiosError(reissueError)
    ? reissueError.response?.status
    : undefined;
  if (reissueStatus === 401 || reissueStatus === 403) {
    await clearTokens();
  }
}
```

**고치기 전에 확인할 것**

- 재발급 API가 리프레시 토큰 만료·무효일 때 어떤 상태 코드를 주는지 백엔드에 확인한다(401인지 403인지, 400을 쓰는지). 위 조건은 그 답에 맞춘다.
- `reissueTokens()` 안에서 직접 던지는 `Error`("refreshToken 없음", "재발급 응답에 토큰이 없음")는 상태 코드가 없다. 리프레시 토큰이 아예 없는 경우는 토큰을 지우는 쪽이 맞으므로 별도로 분기한다.

**확인 방법**: 액세스 토큰을 만료시킨 상태(또는 SecureStore의 액세스 토큰을 임의 값으로 바꾼 상태)에서 비행기 모드를 켜고 아무 조회나 실행한다. 비행기 모드를 끄고 앱을 재시작했을 때 로그인 화면이 나오면 재현된 것이다.

## 2. 세션 만료 후 로그인 화면으로 보내는 처리가 없다

**위치**: [src/api/client.ts:118-121](../../src/api/client.ts), [src/app/index.tsx](../../src/app/index.tsx)

**문제**: 인터셉터 주석은 "재발급 실패 시 토큰을 정리하고 에러를 던진다(화면에서 로그인으로 유도)"라고 하지만, 그 유도를 하는 코드가 없다. `router.replace("/login")`을 호출하는 곳은 로그아웃·탈퇴([src/app/(main)/my.tsx](<../../src/app/(main)/my.tsx>))와 온보딩뿐이다.

그래서 세션이 만료되면 다음과 같이 된다.

1. 토큰은 지워진다.
2. 사용자는 보던 화면에 그대로 남는다.
3. 이후 요청은 토큰 없이 나가 전부 401로 실패하고, 화면마다 에러 Alert·에러 상태가 뜬다.
4. 앱을 재시작해야 `index.tsx`의 게이트가 토큰이 없는 것을 보고 `/login`으로 보낸다.

**개선 방향**: API 계층은 라우터를 모르는 게 좋으므로, 세션 만료를 알리는 콜백을 등록하는 방식을 쓴다.

```ts
// src/api/client.ts
let onSessionExpired: (() => void) | null = null;

export function setOnSessionExpired(handler: (() => void) | null) {
  onSessionExpired = handler;
}

// 인터셉터에서 토큰을 지운 직후
await clearTokens();
onSessionExpired?.();
```

```ts
// src/app/_layout.tsx (루트 레이아웃)
useEffect(() => {
  setOnSessionExpired(() => {
    queryClient.clear(); // 이전 사용자의 캐시 제거
    router.replace("/login");
  });
  return () => setOnSessionExpired(null);
}, [router]);
```

**고려할 점**

- 동시에 여러 요청이 401을 받으면 콜백이 여러 번 불릴 수 있다. `router.replace`가 중복 호출되지 않도록 한 번만 실행되게 막는다.
- 로그인 화면에 "다시 로그인해주세요" 안내를 띄울지 정한다. 아무 설명 없이 로그인 화면으로 바뀌면 사용자가 이유를 알 수 없다.
- 데모 모드에서의 동작은 [docs/demo-mode.md](../demo-mode.md) 규약과 맞는지 확인한다.

**확인 방법**: 로그인한 상태에서 SecureStore의 리프레시 토큰을 무효한 값으로 바꾸고(또는 14일 만료를 기다리는 대신 백엔드에서 토큰을 폐기하고) 액세스 토큰도 만료시킨 뒤 조회를 실행한다. 화면에 그대로 남으면 재현된 것이다.

## 3. 네트워크 오류·5xx 메시지가 사용자에게 그대로 노출된다

**위치**

- [src/api/http-error.ts:20-28](../../src/api/http-error.ts) `toApiHttpError`
- [src/app/(auth)/login.tsx:70-75](<../../src/app/(auth)/login.tsx>)
- [src/app/(auth)/signup.tsx:74-78](<../../src/app/(auth)/signup.tsx>) `errorMessage`
- [src/app/my/edit-profile.tsx:34-37](../../src/app/my/edit-profile.tsx) `errorMessage`

```ts
// 화면 쪽(세 곳이 같은 모양)
error instanceof ApiHttpError
  ? error.message
  : "네트워크 상태를 확인한 뒤 다시 시도해주세요.";
```

**문제**

- 응답 인터셉터가 모든 에러를 `ApiHttpError`로 바꾸므로, API 요청 실패에서는 `error instanceof ApiHttpError`가 항상 참이다. 준비해 둔 한국어 안내 문구는 쓰이지 않는다.
- 응답이 없을 때(`status 0`) `toApiHttpError`는 서버 메시지가 없으니 axios의 `error.message`를 쓴다. 이 값은 `"Network Error"`, `"timeout of 10000ms exceeded"` 같은 영어 문장이고, 그대로 Alert에 뜬다.
- 5xx일 때도 서버가 준 메시지를 그대로 보여준다. 서버 내부 오류 메시지는 사용자에게 의미가 없고 노출하지 않는 게 좋다. 게이트웨이가 만든 502·504는 바디가 JSON이 아닐 수 있어 이때도 axios의 영어 메시지("Request failed with status code 502")가 나온다.

**개선 방향**: "서버 메시지를 보여줘도 되는가"를 상태 코드로 판단하는 함수를 하나 만들어 세 화면이 같이 쓴다. `signup.tsx`의 `isClientError`가 이미 4xx 구분을 하고 있으므로 공용 위치(`src/api/http-error.ts`)로 옮긴다.

```ts
// src/api/http-error.ts
export function isClientError(error: unknown): error is ApiHttpError {
  return (
    error instanceof ApiHttpError && error.status >= 400 && error.status < 500
  );
}

/** Alert 등에 보여줄 사용자용 문구. 4xx만 서버 메시지를 쓴다. */
export function toUserMessage(error: unknown): string {
  if (isClientError(error)) {
    return error.message;
  }
  if (error instanceof ApiHttpError && error.status >= 500) {
    return "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요.";
  }
  return "네트워크 상태를 확인한 뒤 다시 시도해주세요.";
}
```

**고려할 점**: 8번(`status 0`의 중복 사용)과 얽혀 있다. 위 함수는 `status 0`을 전부 네트워크 문구로 바꾸므로, "로그인 응답에 토큰이 없어요." 같은 메시지도 네트워크 문구로 덮인다. 8번을 같이 정리한다.

**확인 방법**: 에뮬레이터를 비행기 모드로 두고 로그인 버튼을 누른다. Alert에 `Network Error`가 보이면 재현된 것이다.

## 4. 재발급 요청에 타임아웃이 없다

**위치**: [src/api/client.ts:62-66](../../src/api/client.ts) `reissueTokens`

**문제**: 재발급은 인터셉터 재귀를 피하려고 `apiClient`가 아닌 기본 `axios`로 보낸다. 그래서 `apiClient`에 건 `timeout: 10_000`이 적용되지 않고, axios 기본값(제한 없음)으로 동작한다.

서버가 응답을 주지 않으면 재발급이 끝나지 않고, `refreshPromise`를 기다리는 모든 요청이 함께 멈춘다. 그 사이 새로 401을 받은 요청도 같은 `refreshPromise`에 합류해 멈춘다.

**개선 방향**: 재발급 요청에 타임아웃을 명시한다.

```ts
const res = await axios.post(
  `${API_BASE_URL}/user/reissue`,
  { refreshToken },
  { headers: { "Content-Type": "application/json" }, timeout: 10_000 },
);
```

타임아웃 값을 상수로 빼서 `apiClient`와 공유하면 둘이 어긋나지 않는다. 1번을 먼저 고쳐야 한다. 지금 상태에서 타임아웃만 추가하면 재발급이 타임아웃될 때마다 토큰이 지워진다.

## 5. 비밀번호 변경의 401이 토큰 재발급을 거친다

**위치**: [src/app/my/edit-profile.tsx:198-213](../../src/app/my/edit-profile.tsx), [src/api/client.ts:109](../../src/api/client.ts)

```ts
// edit-profile.tsx
// 409=닉네임 중복(재확인 유도), 비번 변경 중 400/401=현재 비번 불일치로 본다.
if (changingPassword && (error.status === 400 || error.status === 401)) {
  setError("currentPassword", { message: "현재 비밀번호가 올바르지 않아요." });
}
```

**문제**: `PATCH /user/me`는 재발급 제외 대상(`/user/login`, `/user/reissue`)이 아니다. 백엔드가 "현재 비밀번호 불일치"를 401로 준다면 다음 순서로 진행된다.

1. `PATCH /user/me` → 401
2. 인터셉터가 토큰 만료로 보고 `/user/reissue` 호출(리프레시 토큰도 회전됨)
3. 같은 `PATCH /user/me` 재요청 → 다시 401
4. 그제서야 화면에 에러가 도착

동작은 하지만 불필요한 요청이 두 번 나가고 에러 표시가 늦어진다.

이 API는 URL로 제외할 수 없다. `PATCH /user/me`에서도 액세스 토큰이 실제로 만료돼 401이 올 수 있고, 그때는 재발급이 필요하기 때문이다. 같은 API의 401이 두 가지 뜻을 갖는 게 원인이다.

**개선 방향**

- 먼저 백엔드가 실제로 400과 401 중 무엇을 주는지 확인한다. 코드 주석이 "400/401"이라고 한 것으로 보아 작성 당시 확정되지 않았던 것으로 보인다.
- 400이면 화면의 401 분기를 지우면 끝난다. 재발급을 거치지 않는다.
- 401이면 백엔드에 400(또는 422)으로 바꿔 달라고 요청한다. 401은 "요청자를 식별할 수 없음"이고, 이 경우는 요청자는 식별됐는데 입력값이 틀린 것이라 4xx 중에서도 400 계열이 맞다.

같은 이유로 로그인 API의 401("자격 증명 불일치")은 문제가 없다. 로그인 요청에는 토큰이 없어서 401의 뜻이 하나뿐이고, 재발급 제외 대상에도 들어 있다.

**확인 방법**: `adb logcat -s ReactNativeJS:V`를 켜고 프로필 수정에서 현재 비밀번호를 틀리게 입력한다. `[API ✗] 401 /user/me` 뒤에 `/user/reissue` 요청이 보이면 재현된 것이다.

## 6. 조회 재시도가 상태 코드를 구분하지 않는다

**위치**: [src/api/query-client.ts:8](../../src/api/query-client.ts)

```ts
queries: { staleTime: 60 * 1000, retry: 1 },
```

**문제**: `retry: 1`은 실패 원인과 관계없이 한 번 더 요청한다. 4xx는 같은 요청을 다시 보내도 결과가 같으므로 재시도가 의미 없다. 404·403인 조회도 한 번 더 요청하고, React Query의 재시도 대기 시간(기본 1초)만큼 에러 화면이 늦게 뜬다.

**개선 방향**: 다시 보내면 성공할 수 있는 실패(5xx, 응답 없음)만 재시도한다.

```ts
retry: (failureCount, error) => {
  if (failureCount >= 1) {
    return false;
  }
  // 4xx는 재시도해도 결과가 같다.
  return !isClientError(error);
},
```

`isClientError`는 3번에서 공용으로 옮긴 함수를 쓴다. 뮤테이션은 React Query 기본값이 재시도 없음이라 지금 그대로 둔다(등록·수정 요청은 자동 재시도하면 중복 처리될 수 있다).

## 7. `refreshPromise` 정리가 세 군데 흩어져 있다

**위치**: [src/api/client.ts:114-119](../../src/api/client.ts)

**문제**: `refreshPromise = null`이 성공 경로와 실패 경로에 각각 있고, 재발급을 기다리는 요청마다 실행된다. 지금은 동작에 문제가 없지만 경로가 추가되면 빠뜨리기 쉽다.

**개선 방향**: Promise를 만드는 곳에서 한 번만 정리한다.

```ts
refreshPromise ??= reissueTokens().finally(() => {
  refreshPromise = null;
});
await refreshPromise;
```

1번·2번을 고칠 때 같이 정리한다.

## 8. `status 0`이 서로 다른 두 상황에 쓰인다

**위치**: [src/api/http-error.ts:23](../../src/api/http-error.ts), [src/api/user.ts](../../src/api/user.ts)의 `login`·`confirmEmailVerification`·`updateMyProfile`

**문제**: `status 0`의 뜻이 둘이다.

- 응답이 없었다(네트워크 끊김, 타임아웃). `toApiHttpError`가 만든다.
- 응답은 2xx로 왔는데 필요한 값이 없었다("로그인 응답에 토큰이 없어요." 등). API 함수가 직접 `new ApiHttpError(0, ...)`로 던진다.

지금은 둘을 구분해서 처리하는 코드가 없어 문제가 드러나지 않는다. 3번이나 6번처럼 `status 0`을 "네트워크 문제"로 해석하는 코드를 넣으면, 두 번째 경우가 네트워크 안내 문구로 덮이거나 재시도 대상이 된다.

**개선 방향**: 둘 중 하나를 구분할 수 있게 한다. 예를 들어 `ApiHttpError`에 `isNetworkError` 같은 필드를 두거나, 두 번째 경우를 별도 에러 클래스로 던진다. 3번을 고칠 때 같이 정한다.

## 9. 상태 코드 분기 구문이 반복된다

**위치**: `login.tsx`, `signup.tsx`, `edit-profile.tsx`, `user.ts`

**문제**: `error instanceof ApiHttpError && error.status === 409` 형태가 여러 화면에 반복된다.

**개선 방향**: 타입 가드를 하나 둔다.

```ts
// src/api/http-error.ts
export function hasStatus(error: unknown, status: number): error is ApiHttpError {
  return error instanceof ApiHttpError && error.status === status;
}

// 사용
if (hasStatus(error, 409)) { ... }
```

급하지 않다. 3번에서 `http-error.ts`를 고칠 때 같이 넣으면 된다.

## 작업 순서 제안

1. **3 + 8 + 9**: `http-error.ts`에 공용 함수를 모으고 화면 세 곳의 메시지 처리를 바꾼다. 화면 변화가 바로 보이고 다른 항목의 준비 작업이 된다.
2. **1 + 2 + 4 + 7**: 응답 인터셉터의 재발급 흐름을 한 번에 고친다. 백엔드에 재발급 실패 시 상태 코드를 먼저 확인한다.
3. **6**: 조회 재시도 조건을 바꾼다.
4. **5**: 백엔드 확인 결과에 따라 화면 분기를 지우거나 백엔드에 변경을 요청한다.

2번 묶음은 인증 흐름을 건드리므로, 고친 뒤 로그인·자동 재발급·로그아웃·탈퇴를 에뮬레이터에서 직접 확인한다.
