// 마이(플로우 D) API 스펙 초안 — `GET /user/me`, `/user/me/passport`(+`/{id}`).
// 임의로 바꾸지 말 것: 백엔드 담당과 먼저 합의한다.

// 가입 방식(로그인한 방법이 아님). 카카오를 연동한 이메일 회원도 EMAIL이다.
export type LoginType = "EMAIL" | "KAKAO";

/** 여권 공개 범위. 기본값은 PRIVATE. */
export type ProfileVisibility = "PUBLIC" | "FRIENDS" | "PRIVATE";

export interface UserSummary {
  userId: string;
  nickname: string;
  profileImageUrl: string | null;
  profileVisibility: ProfileVisibility;
  reviewCount: number;
  /** 모은 도장 수(= 여권 도장 개수에서 파생). */
  stampCount: number;
  /** 이메일 제공에 동의하지 않은 카카오 회원은 null. */
  email: string | null;
  loginType: LoginType;
  /** 카카오로 가입한 회원도 true다. */
  kakaoLinked: boolean;
  friendCount: number;
  hasUnreadFriendRequest: boolean;
  friendCode: string | null;
}

export interface UserLoginRequest {
  email: string;
  password: string;
}

// 약관 코드(swagger AgreementRequest.termCode enum).
export type TermCode = "TERMS_OF_SERVICE" | "PRIVACY" | "AGE_14";

export interface AgreementRequest {
  termCode: TermCode;
  agreed: boolean;
}

// 이메일 인증번호 발송 요청(swagger EmailVerificationSendRequest). 성공 시 바디 없음(200).
export interface EmailVerificationSendRequest {
  email: string;
}

// 이메일 인증번호 확인 요청(swagger EmailVerificationConfirmRequest). code는 6자리 숫자(`\d{6}`).
export interface EmailVerificationConfirmRequest {
  email: string;
  code: string;
}

// 이메일 인증번호 확인 응답(swagger EmailVerificationConfirmResponse). 토큰을 회원가입에 그대로 동봉한다.
export interface EmailVerificationConfirmResponse {
  verificationToken: string;
}

// 회원가입 요청(swagger SignUpRequest). 성공 시 바디·토큰 없음(200) → 이어서 login 호출.
// verificationToken은 이메일 인증 확인 응답에서 받은 값(최대 64자, 필수).
export interface UserSignUpRequest {
  email: string;
  nickname: string;
  password: string;
  agreements: AgreementRequest[];
  verificationToken: string;
}

// 카카오 로그인 요청(명세 11.18 POST /user/oauth/kakao).
export interface KakaoLoginRequest {
  kakaoAccessToken: string;
}

export interface KakaoLoginResponse {
  result: "LOGIN" | "SIGNUP_REQUIRED";
  refreshToken?: string;
  signupToken?: string;
}

export interface KakaoSignUpRequest {
  signupToken: string;
  nickname: string;
  agreements: AgreementRequest[];
}

export type KakaoLoginResult =
  { result: "LOGIN" } | { result: "SIGNUP_REQUIRED"; signupToken: string };

// 비밀번호 재설정 요청. code는 6자리 숫자(10분 유효), newPassword는 8~64자.
export interface PasswordResetConfirmRequest {
  email: string;
  code: string;
  newPassword: string;
}

// 프로필 수정 요청(swagger UserPatchRequest). nickname은 항상 필수(비번만 바꿔도 함께 보낸다).
// 비밀번호 변경 시에만 pastPassword+newPassword를 넣는다(newPassword 8~64).
export interface UserPatchRequest {
  nickname: string;
  pastPassword?: string;
  newPassword?: string;
}

// 프로필 수정/토큰 재발급 응답(swagger RefreshTokenResponse). 서버가 refresh를 회전시킨다.
export interface RefreshTokenResponse {
  refreshToken: string;
}

// `GET /user/me` 서버 응답(swagger UserProfileResponse, camelCase).
export interface UserProfileResponse {
  userId: string;
  email: string | null;
  nickname: string;
  reviewCount: number;
  stampCount: number;
  savedStoreCount: number;
  loginType: LoginType;
  kakaoLinked: boolean;
  profileImageUrl?: string | null;
  profileVisibility?: ProfileVisibility;
  friendCount?: number;
  hasUnreadFriendRequest?: boolean;
  friendCode?: string | null;
}

// 도장 생성 상태(swagger PassportStatus enum). READY=stampUrl 렌더,
// PENDING=생성 중(발도장 폴백), FALLBACK=세그멘테이션 미달(실루엣 폴백).
export type PassportServerStatus = "PENDING" | "READY" | "FALLBACK";

// `GET /user/me/passport` 목록 한 건(PassportSummaryResponse). storeName·photoUrl·storeId 없음 — 상세에만 있다.
export interface PassportSummaryResponse {
  id: string;
  stampUrl: string | null;
  status: PassportServerStatus;
  createdAt: string;
  hasDiary: boolean;
  commentCount: number;
  likeCount: number;
}

// `GET /user/me/passport/{passportId}` 상세(PassportDetailResponse). 목록 필드 + 가게·원본사진.
export interface PassportDetailResponse {
  id: string;
  storeId: string;
  reviewId: string;
  stampUrl: string | null;
  status: PassportServerStatus;
  /** 원본 사진. 세그멘테이션 미달 시 null → 실루엣 폴백. */
  photoUrl: string | null;
  storeName: string;
  createdAt: string;
  diary: string | null;
  diaryUpdatedAt: string | null;
  commentCount: number;
  /** 내가 눌렀는지(liked)는 내 도장 응답에 없다. */
  likeCount: number;
}

// 앱 도장 상태(서버 enum과 1:1, 경계에서 매핑).
export type PassportStatus = "pending" | "ready" | "fallback";

// 여권 목록 아이템(앱 형태). 책 도장은 stampUrl·status만으로 렌더한다(가게 정보 없음).
export interface PassportSummary {
  id: string;
  stampUrl: string | null;
  status: PassportStatus;
  createdAt: string;
  hasDiary: boolean;
}

// 여권 도장 상세(앱 형태). 목록 요약 + 가게·원본사진(상세 탭 시 채운다).
export interface PassportStamp {
  id: string;
  storeId: string;
  storeName: string;
  stampUrl: string | null;
  status: PassportStatus;
  /** 원본 사진. 세그멘테이션 미달 시 null → 실루엣 폴백. */
  photoUrl: string | null;
  createdAt: string;
  diary: string | null;
  commentCount: number;
  likeCount: number;
}
