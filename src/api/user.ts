import {
  apiClient,
  clearTokens,
  getAccessTokenFromResponse,
  getRefreshToken,
  refreshTokens,
  saveTokensFromResponse,
  setAccessToken,
  setLoggingOut,
  setRefreshToken,
} from "@/api/client";
import { getDemoMode } from "@/api/demo";
import { API_ENDPOINTS } from "@/api/endpoints";
import { ApiHttpError, hasStatus } from "@/api/http-error";
import { imageFilePart, MULTIPART_HEADERS } from "@/api/multipart";
import type {
  EmailVerificationConfirmRequest,
  EmailVerificationConfirmResponse,
  PassportDetailResponse,
  PassportServerStatus,
  PassportStamp,
  PassportStatus,
  PassportSummary,
  PassportSummaryResponse,
  PasswordResetConfirmRequest,
  ProfileVisibility,
  RefreshTokenResponse,
  UserLoginRequest,
  UserPatchRequest,
  UserProfileResponse,
  UserSignUpRequest,
  UserSummary,
  KakaoLoginRequest,
  KakaoLoginResponse,
  KakaoLoginResult,
  KakaoSignUpRequest,
} from "@/types/user";
import { resizeProfilePhoto } from "@/utils/image";

const PASSPORT_STATUS_MAP: Record<PassportServerStatus, PassportStatus> = {
  PENDING: "pending",
  READY: "ready",
  FALLBACK: "fallback",
};

// user 도메인 단일 호출 함수. 다른 도메인(store/review/course)도 이 파일을 본떠 추가한다.

// 회원가입: 성공(200) 시 바디·토큰이 없다 → 화면에서 이어서 login을 호출해 자동 로그인한다.
// 이메일/닉네임이 이미 있으면 409가 온다(경계는 그대로 던지고 화면에서 인라인 처리).
// verificationToken(이메일 인증 확인 응답)이 없으면 400, 만료·무효·재사용이면 403.
export async function signUp(body: UserSignUpRequest): Promise<void> {
  await apiClient.post(API_ENDPOINTS.user.signUp, body);
}

// 이메일 인증번호 발송(`POST /user/email-verification/send`). 성공 시 바디 없음(200).
// 형식 오류 400·이미 가입된 이메일 409·1분 내 재요청 429는 ApiHttpError로 그대로 던진다(화면에서 인라인 처리).
export async function sendEmailVerification(email: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.user.emailVerificationSend, { email });
}

// 이메일 인증번호 확인(`POST /user/email-verification/confirm`). 성공 시 verificationToken을 돌려준다.
// 코드 불일치·만료는 ApiHttpError로 그대로 던진다. 200인데 토큰이 없으면 가입에 쓸 수 없으니 실패 처리.
export async function confirmEmailVerification(
  body: EmailVerificationConfirmRequest,
): Promise<string> {
  const { data } = await apiClient.post<EmailVerificationConfirmResponse>(
    API_ENDPOINTS.user.emailVerificationConfirm,
    body,
  );
  if (!data?.verificationToken) {
    throw new ApiHttpError(0, "이메일 인증 응답에 토큰이 없어요.");
  }
  return data.verificationToken;
}

// 닉네임 중복 확인: 사용 가능이면 true, 중복(409)이면 false.
export async function checkNicknameAvailable(
  nickname: string,
): Promise<boolean> {
  try {
    await apiClient.get(API_ENDPOINTS.user.checkNickname, {
      params: { nickname },
    });
    return true;
  } catch (error) {
    if (hasStatus(error, 409)) {
      return false;
    }
    throw error;
  }
}

// 로그인: access는 응답 헤더(Authorization), refresh는 바디로 온다.
export async function login(body: UserLoginRequest): Promise<void> {
  const res = await apiClient.post<{ refreshToken: string }>(
    API_ENDPOINTS.user.login,
    body,
  );
  await saveTokensFromResponse(res);
}

// 카카오 로그인(POST /user/oauth/kakao). LOGIN이면 토큰 저장, SIGNUP_REQUIRED면 signupToken 반환.
export async function kakaoLogin(
  kakaoAccessToken: string,
): Promise<KakaoLoginResult> {
  const body: KakaoLoginRequest = { kakaoAccessToken };
  const res = await apiClient.post<KakaoLoginResponse>(
    API_ENDPOINTS.user.kakaoLogin,
    body,
  );

  if (res.data.result === "LOGIN") {
    await saveTokensFromResponse(res);
    return { result: "LOGIN" };
  }

  const signupToken = res.data.signupToken;
  if (!signupToken) {
    throw new ApiHttpError(0, "카카오 로그인 응답에 가입 토큰이 없어요.");
  }
  return { result: "SIGNUP_REQUIRED", signupToken };
}

// 카카오 회원가입(POST /user/oauth/kakao/signUp). 성공 시 바로 로그인 상태가 되도록 토큰을 저장한다.
// 403(signupToken 만료 10분)·409(닉네임 중복)는 ApiHttpError로 그대로 던진다.
export async function kakaoSignUp(body: KakaoSignUpRequest): Promise<void> {
  const res = await apiClient.post<KakaoLoginResponse>(
    API_ENDPOINTS.user.kakaoSignUp,
    body,
  );
  await saveTokensFromResponse(res);
}

export async function linkKakao(kakaoAccessToken: string): Promise<void> {
  const body: KakaoLoginRequest = { kakaoAccessToken };
  await apiClient.post(API_ENDPOINTS.user.kakaoLink, body);
}

// 카카오 쪽 연결도 서버가 끊는다(앱에서 SDK unlink를 부르지 않는다).
export async function unlinkKakao(): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.user.kakaoLink);
}

// 가입되지 않은 이메일이어도 200이 온다.
export async function sendPasswordResetCode(email: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.user.passwordResetSend, { email });
}

// 코드 불일치·만료·5회 초과는 모두 400이다.
export async function resetPassword(
  body: PasswordResetConfirmRequest,
): Promise<void> {
  await apiClient.post(API_ENDPOINTS.user.passwordResetConfirm, body);
}

export async function getMyProfile(): Promise<UserSummary> {
  // 현재 모드(demo)를 붙여 리뷰 목록·여권과 같은 공간의 개수를 받는다(모드가 다르면 서로 0).
  const { data } = await apiClient.get<UserProfileResponse>(
    API_ENDPOINTS.user.me,
    { params: { demo: getDemoMode() } },
  );
  return {
    userId: String(data.userId),
    nickname: data.nickname,
    profileImageUrl: data.profileImageUrl ?? null,
    profileVisibility: data.profileVisibility ?? "PRIVATE",
    reviewCount: data.reviewCount,
    stampCount: data.stampCount,
    email: data.email,
    loginType: data.loginType,
    kakaoLinked: data.kakaoLinked,
    friendCount: data.friendCount ?? 0,
    hasUnreadFriendRequest: data.hasUnreadFriendRequest ?? false,
    friendCode: data.friendCode ?? null,
  };
}

// 내 정보 수정(`PATCH /user/me`). nickname은 항상, 비번 변경 시 pastPassword+newPassword를 보낸다.
// 성공 시 서버가 refresh를 회전시켜 새 refreshToken을 준다 → 저장한다(옛 refresh로 재발급 방지).
// 새 access는 응답 헤더로 온다. 헤더가 없어도 다음 401에서 새 refresh로 재발급된다.
export async function updateMyProfile(body: UserPatchRequest): Promise<void> {
  const res = await apiClient.patch<RefreshTokenResponse>(
    API_ENDPOINTS.user.me,
    body,
  );
  // refresh가 없으면 저장 성공으로 볼 수 없다(옛 refresh 유지 시 이후 재발급 실패) → login/reissue처럼 던진다.
  if (!res.data?.refreshToken) {
    throw new ApiHttpError(0, "프로필 수정 응답에 토큰이 없어요.");
  }
  // access 저장이 실패해도 새 refresh로 재발급할 수 있게 refresh를 먼저 저장한다.
  await setRefreshToken(res.data.refreshToken);
  const accessToken = getAccessTokenFromResponse(res);
  if (accessToken) {
    await setAccessToken(accessToken);
  }
}

export async function uploadProfileImage(uri: string): Promise<void> {
  let photoUri: string;
  try {
    photoUri = await resizeProfilePhoto(uri);
  } catch {
    throw new ApiHttpError(
      0,
      "사용할 수 없는 사진이에요. 다른 사진을 골라주세요.",
    );
  }
  const form = new FormData();
  form.append("image", imageFilePart(photoUri, "image") as unknown as Blob);
  await apiClient.put(API_ENDPOINTS.user.profileImage, form, {
    headers: MULTIPART_HEADERS,
  });
}

export async function deleteProfileImage(): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.user.profileImage);
}

export async function updateProfileVisibility(
  profileVisibility: ProfileVisibility,
): Promise<void> {
  await apiClient.patch(API_ENDPOINTS.user.settings, { profileVisibility });
}

async function postLogout(): Promise<void> {
  const refreshToken = await getRefreshToken();
  await apiClient.post(API_ENDPOINTS.user.logout, { refreshToken });
}

export async function logout(): Promise<void> {
  setLoggingOut(true);
  // refresh 읽기 실패까지 포함해 어떤 경로로 끝나도 토큰은 정리한다(남은 토큰으로 자동 로그인 방지).
  try {
    try {
      await postLogout();
    } catch (error) {
      if (!hasStatus(error, 401)) {
        throw error;
      }
      await refreshTokens();
      await postLogout();
    }
  } finally {
    try {
      await clearTokens();
    } finally {
      setLoggingOut(false);
    }
  }
}

export async function deleteUser(): Promise<void> {
  // 탈퇴가 성공한 뒤에만 토큰을 지운다(실패 시 계정은 남아있으므로 로그인 유지).
  await apiClient.delete(API_ENDPOINTS.user.me);
  await clearTokens();
}

export function mapPassportSummary(
  item: PassportSummaryResponse,
): PassportSummary {
  return {
    id: String(item.id),
    stampUrl: item.stampUrl ?? null,
    status: PASSPORT_STATUS_MAP[item.status] ?? "pending",
    createdAt: item.createdAt,
    hasDiary: item.hasDiary,
  };
}

export function mapPassportDetail(
  data: Omit<PassportDetailResponse, "reviewId" | "diaryUpdatedAt">,
): PassportStamp {
  return {
    id: String(data.id),
    storeId: String(data.storeId),
    storeName: data.storeName,
    stampUrl: data.stampUrl ?? null,
    status: PASSPORT_STATUS_MAP[data.status] ?? "pending",
    photoUrl: data.photoUrl ?? null,
    createdAt: data.createdAt,
    diary: data.diary ?? null,
    commentCount: data.commentCount,
    likeCount: data.likeCount,
  };
}

// 여권 도장 목록(`GET /user/me/passport`). storeName·photoUrl 없이 stampUrl·status만 온다.
// size 상한은 10(swagger). 책 도장은 status 3분기로 렌더한다.
export async function getPassport(
  page = 0,
  size = 10,
): Promise<PassportSummary[]> {
  const { data } = await apiClient.get<PassportSummaryResponse[]>(
    API_ENDPOINTS.user.passport,
    { params: { page, size, demo: getDemoMode() } },
  );
  return data.map(mapPassportSummary);
}

// 여권 도장 상세(`GET /user/me/passport/{id}`). 가게·원본사진을 여기서 받아 채운다.
export async function getPassportDetail(
  passportId: string,
): Promise<PassportStamp> {
  const { data } = await apiClient.get<PassportDetailResponse>(
    API_ENDPOINTS.user.passportDetail(passportId),
    { params: { demo: getDemoMode() } },
  );
  return mapPassportDetail(data);
}

// 처음 쓰기와 수정이 같은 요청이다. 빈 글은 400.
export async function saveDiary(
  passportId: string,
  content: string,
): Promise<void> {
  await apiClient.put(API_ENDPOINTS.user.passportDiary(passportId), {
    content,
  });
}

export async function deleteDiary(passportId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.user.passportDiary(passportId));
}
