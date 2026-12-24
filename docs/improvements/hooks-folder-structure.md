# `src/hooks` 폴더 구조 개선

_작성: 2026-12-21_

> **상태: 해결** (2026-12-23, `refactor/folder-structure`, [PR #85](https://github.com/KTO-TourData-2026/walwang-app/pull/85))
>
> - 훅 31개를 아래 제안대로 옮겼다. import 수정 대상은 17개가 아니라 `kakao-signup.tsx`를 포함한 18개였다.
> - 이메일 가입 훅 3개는 삭제하지 않고 `hooks/user/`로 옮겼다. 안 쓰는 코드를 정리할 때 함께 삭제한다.
> - `constants`·`components`·`api` 정리도 함께 진행했다. 자세한 내용은 PR을 참고한다.
>
> 아래 본문은 작업 전에 작성한 기록이라 그대로 둔다.

`src/hooks`에 훅 파일이 한 폴더에 모여 있어 원하는 훅을 찾기 어렵다. 폴더를 도메인별로 나누는 방법과 작업 시점을 정리한 메모다. 코드 로직은 바꾸지 않고 파일 위치와 import 경로만 바꾼다.

- **확인 수준**: 파일 목록과 각 훅의 import를 읽고 정리했다. 실제로 옮겨 본 것은 아니다.
- **기준 시점**: v1.3.2, `feat/kakao-auth` 브랜치의 `c476617`. 그 뒤에 훅이 추가·삭제되면 아래 표를 다시 맞춘다.
- **작업 시점**: 12/24 배포 이후, `refactor/` 브랜치에서 따로 한다. 이유는 "작업 시점" 절에 적었다.

## 요약

| 항목                | 현재                            | 개선 후                                   |
| ------------------- | ------------------------------- | ----------------------------------------- |
| `src/hooks`         | 파일 32개가 한 폴더에 섞여 있음 | `src/api`와 같은 기준으로 도메인 폴더 4개 |
| `src/components/ui` | 공용 부품 15개                  | 그대로 둔다                               |
| 바뀌는 코드         | -                               | import 경로만 (로직 변경 없음)            |
| 영향 받는 파일      | -                               | 훅을 import하는 파일 17개                 |

## 1. 현재 문제

**위치**: [src/hooks](../../src/hooks)

**문제**

- user·store·review·course 훅이 파일 이름 알파벳순으로 섞여 있다. 예를 들어 리뷰 관련 훅(`use-create-review-mutation`, `use-my-reviews-query`, `use-verify-receipt-mutation` 등)을 찾으려면 32개를 전부 훑어야 한다.
- 훅이 어떤 API 파일을 감싸는지 파일 이름만으로는 알 수 없다. `use-passport-query`는 이름만 보면 별도 도메인 같지만 실제로는 `@/api/user`를 호출한다.

`src/components/ui`는 정리하지 않는다. 15개 모두 화면과 상관없는 공용 부품(버튼, 입력칸, 모달 등)이라 한 폴더에 있는 게 맞고, 도메인별 컴포넌트는 이미 `src/components/map`, `review`, `my` 등으로 나뉘어 있다.

## 2. 개선 방향

`src/api`가 이미 `user.ts`, `store.ts`, `review.ts`, `course.ts`로 나뉘어 있다. 훅도 **자기가 호출하는 API 파일과 같은 이름의 폴더**에 둔다. 그러면 "API 함수가 `api/review.ts`에 있으면 그 훅은 `hooks/review/`에 있다"가 항상 성립한다.

- 파일 이름은 그대로 둔다. 폴더만 옮긴다.
- API를 호출하지 않는 공용 훅(`use-debounced-value`)은 `src/hooks` 최상위에 둔다.
- 파일은 `git mv`로 옮긴다. 그래야 git이 이동으로 인식해 파일별 커밋 이력이 이어진다.

```
src/hooks/
  user/
  store/
  review/
  course/
  use-debounced-value.ts
```

**훅별 이동 위치** (각 훅이 import하는 `@/api/*` 파일 기준)

| 폴더      | 훅                                                                                                                                                                                                                                                                                                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user/`   | `use-check-nickname-mutation`, `use-confirm-email-verification-mutation`, `use-delete-account-mutation`, `use-kakao-login-mutation`, `use-kakao-signup-mutation`, `use-login-mutation`, `use-logout-mutation`, `use-my-profile-query`, `use-passport-detail-query`, `use-passport-query`, `use-send-email-verification-mutation`, `use-signup-mutation`, `use-update-profile-mutation` (13개) |
| `store/`  | `use-alternative-stores-query`, `use-saved-stores-query`, `use-store-detail-query`, `use-store-reviews-query`, `use-store-search-query`, `use-stores-query`, `use-toggle-saved-store-mutation` (7개)                                                                                                                                                                                          |
| `review/` | `use-create-review-mutation`, `use-delete-review-mutation`, `use-my-reviews-query`, `use-report-review-mutation`, `use-verify-receipt-mutation` (5개)                                                                                                                                                                                                                                         |
| `course/` | `use-course-detail-query`, `use-delete-course-mutation`, `use-recommend-course-query`, `use-rename-course-mutation`, `use-save-course-mutation`, `use-saved-courses-query` (6개)                                                                                                                                                                                                              |
| 최상위    | `use-debounced-value` (1개)                                                                                                                                                                                                                                                                                                                                                                   |

**import 경로 변경 예시**

```ts
// 전
import { useLoginMutation } from "@/hooks/use-login-mutation";

// 후
import { useLoginMutation } from "@/hooks/user/use-login-mutation";
```

**import를 고쳐야 하는 파일** (17개)

- `src/app/(auth)/login.tsx`, `src/app/(auth)/signup.tsx`
- `src/app/(main)/map.tsx`, `src/app/(main)/my.tsx`, `src/app/(main)/saved.tsx`
- `src/app/my/edit-profile.tsx`, `src/app/my/reviews.tsx`, `src/app/my/stamp/[stampId].tsx`
- `src/app/recommend/result.tsx`
- `src/app/review/[placeId]/done.tsx`, `form.tsx`, `receipt.tsx`, `result.tsx`
- `src/app/store/[placeId]/index.tsx`, `src/app/store/[placeId]/reviews.tsx`
- `src/components/recommend/start-point-field.tsx`
- `src/hooks/use-store-search-query.ts` (훅끼리 import하는 경우. 옮긴 뒤 경로가 바뀐다)

**고치기 전에 정할 것**

- **passport 훅 위치**: 기준대로면 `user/`다. passport API가 나중에 `src/api/passport.ts`로 분리되면 그때 `hooks/passport/`로 같이 옮긴다. 미리 `passport/` 폴더를 만들면 "API 파일과 같은 폴더" 기준이 깨진다.
- **이메일 가입 훅 정리**: 이메일 가입은 12/24에 종료된다. `use-signup-mutation`, `use-send-email-verification-mutation`, `use-confirm-email-verification-mutation`을 지우기로 했다면 **먼저 지우고 나서** 옮긴다. 옮긴 다음 지우면 PR이 두 번 같은 파일을 건드린다. `use-check-nickname-mutation`은 카카오 가입 화면에서도 쓰므로 남긴다.
- **[CLAUDE.md](../../CLAUDE.md) 디렉토리 구조**: `hooks/` 설명을 새 구조에 맞게 고친다.

## 3. 작업 시점

배포 전이나 `feat/kakao-auth` 안에서 하지 않는다.

- **배포 직전 위험**: 파일 이동은 로직 변경이 없어도, import 경로를 하나라도 빠뜨리면 앱이 시작할 때 깨진다.
- **카카오 PR과 섞임**: `feat/kakao-auth`에서 옮기면 카카오 기능 변경과 경로 변경 32개가 한 PR에 들어가 리뷰가 어려워진다.
- **따로 하면 PR이 단순함**: "이동과 import 경로 수정만" 있는 PR은 로직이 하나도 안 바뀌었는지만 보면 된다.

## 작업 순서 제안

1. 12/24 배포와 `feat/kakao-auth` 머지가 끝난 뒤 `develop`에서 `refactor/hooks-folder` 브랜치를 만든다.
2. 이메일 가입 훅을 지울지 정하고, 지운다면 먼저 지운다.
3. `git mv`로 훅을 도메인 폴더로 옮긴다.
4. import 경로를 고친다. `npm run typecheck`가 빠진 경로를 전부 잡는다.
5. `npm run lint`로 import 순서(`import/order`)를 확인하고, `npm run format`을 돌린다.
6. CLAUDE.md 디렉토리 구조 설명을 고친다.
7. 에뮬레이터에서 앱을 켜고 로그인 → 지도 → 가게 상세 → 리뷰 → 마이페이지를 한 번 지나가며 화면이 다 열리는지 확인한다.
