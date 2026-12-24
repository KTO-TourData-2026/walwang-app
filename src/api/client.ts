import axios, {
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import * as SecureStore from "expo-secure-store";

import {
  ApiHttpError,
  SessionExpiredError,
  toApiHttpError,
} from "@/api/http-error";

/**
 * [환경변수 함정] RN에는 process.env가 없다.
 * Expo가 번들 타임에 EXPO_PUBLIC_ 접두사가 붙은 값만 문자열로 치환해준다.
 * 그래서 process.env.EXPO_PUBLIC_API_BASE_URL 처럼 "통째로" 써야 하고,
 * const key = 'EXPO_PUBLIC_API_BASE_URL'; process.env[key] 같은 동적 접근은 undefined가 된다.
 *
 * 또 .env를 고치면 Metro 캐시 때문에 반영이 안 된다. `npx expo start -c` 로 재시작할 것.
 */
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";

export const ACCESS_TOKEN_KEY = "walwang.accessToken";
export const REFRESH_TOKEN_KEY = "walwang.refreshToken";

const REQUEST_TIMEOUT_MS = 10_000;

// axios는 default export에 create를 노출하는데, import/no-named-as-default-member가
// 이를 오탐으로 잡는다. axios.create는 정식 사용법이라 이 줄만 규칙을 끈다.
// eslint-disable-next-line import/no-named-as-default-member
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { "Content-Type": "application/json" },
});

/**
 * 요청마다 SecureStore에서 토큰을 읽어 Authorization 헤더에 넣는다.
 *
 * [함정] SecureStore는 웹의 localStorage와 달리 전부 비동기(Promise)다.
 * 그래서 인터셉터를 async로 선언한다 — axios는 Promise를 반환하는 인터셉터를 지원한다.
 * 동기로 읽으려 하면 값이 항상 undefined가 되어 401만 계속 받게 된다.
 *
 * SecureStore는 네이티브 전용이라 웹에서는 동작하지 않는다.
 * 웹 지원이 필요해지면 Platform.OS로 분기해 localStorage를 쓸 것.
 */
apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // dev 전용 요청 로깅. adb logcat -s ReactNativeJS:V 로 확인. 프로덕션 번들엔 포함되지 않음.
  if (__DEV__) {
    console.info(`[API →] ${config.method?.toUpperCase()} ${config.url}`);
  }

  return config;
});

/** 같은 요청이 두 번 처리되지 않게 하는 헤더. 리뷰·코스 저장·댓글·친구 요청만 지원한다. */
export function idempotencyHeader(key: string) {
  return { "Idempotency-Key": key };
}

let onSessionExpired: (() => void) | null = null;

/** 세션이 만료돼 토큰을 지운 직후 한 번 호출된다. */
export function setOnSessionExpired(handler: (() => void) | null) {
  onSessionExpired = handler;
}

let loggingOut = false;

/** 로그아웃 중에는 로그아웃한 화면이 이동을 맡으므로 세션 만료를 알리지 않는다. */
export function setLoggingOut(value: boolean) {
  loggingOut = value;
}

async function expireSession() {
  await clearTokens();
  if (!loggingOut) {
    onSessionExpired?.();
  }
}

/**
 * refreshToken으로 access를 재발급한다(POST /user/reissue).
 * 인터셉터 재귀를 피하려고 raw axios를 쓴다. 새 access=응답 헤더, 새 refresh=바디(14일 슬라이딩).
 * 서버가 401로 거절했을 때만 세션을 끝낸다. 네트워크 오류·5xx는 토큰을 남겨 다음 요청에서 다시 시도한다.
 */
async function reissueTokens() {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    // 둘 다 없으면 이미 끝난 세션의 늦은 401이라 다시 알리지 않는다.
    if (await SecureStore.getItemAsync(ACCESS_TOKEN_KEY)) {
      await expireSession();
    }
    throw new SessionExpiredError();
  }

  // 응답을 기다리는 동안 로그아웃하거나 다시 로그인했으면 저장된 토큰을 건드리지 않는다.
  const isCurrent = async () => (await getRefreshToken()) === refreshToken;

  let res: AxiosResponse<{ refreshToken?: string }>;
  try {
    res = await axios.post(
      `${API_BASE_URL}/user/reissue`,
      { refreshToken },
      {
        headers: { "Content-Type": "application/json" },
        timeout: REQUEST_TIMEOUT_MS,
      },
    );
  } catch (error) {
    const reissueError = toApiHttpError(error);
    if (reissueError.status !== 401) {
      throw reissueError;
    }
    if (await isCurrent()) {
      await expireSession();
      throw new SessionExpiredError();
    }
    throw await toTokenReplacedError();
  }

  if (!(await isCurrent())) {
    throw await toTokenReplacedError();
  }
  await saveTokensFromResponse(res);
}

/** 새 토큰이 있으면 로그인은 유효하므로, 화면이 실패를 안내하도록 세션 만료와 다른 에러를 준다. */
async function toTokenReplacedError() {
  return (await getRefreshToken())
    ? new ApiHttpError(0, "요청을 처리하지 못했어요. 다시 시도해주세요.")
    : new SessionExpiredError();
}

let refreshPromise: Promise<void> | null = null;

/** 동시 401이 여러 번 재발급을 부르지 않도록 진행 중 Promise를 공유한다(single-flight). */
export function refreshTokens(): Promise<void> {
  refreshPromise ??= reissueTokens().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

/**
 * 응답 인터셉터: 401이면 refreshToken으로 1회 재발급 후 원 요청을 재시도한다.
 * 재발급에 실패하면 원래 401 대신 재발급 실패 원인(세션 만료·네트워크·5xx)을 던진다.
 * 그 외 에러는 공통 ApiHttpError로 정규화한다.
 */
apiClient.interceptors.response.use(
  (response) => {
    // dev 전용 응답 로깅.
    if (__DEV__) {
      console.info(`[API ←] ${response.status} ${response.config.url}`);
    }
    return response;
  },
  async (error) => {
    const config = error?.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error?.response?.status;
    const url = config?.url ?? "";

    // dev 전용 에러 로깅(status·경로·서버 메시지).
    if (__DEV__) {
      const body = error?.response?.data as { message?: string } | undefined;
      console.info(
        `[API ✗] ${status ?? "-"} ${url}`,
        body?.message ?? error?.message ?? "",
      );
    }

    // 로그아웃은 바디의 refreshToken도 새 값으로 바꿔야 해서 logout()이 직접 재시도한다.
    const skip =
      url.includes("/user/reissue") ||
      url.includes("/user/login") ||
      url.includes("/user/logout") ||
      url.includes("/user/oauth/kakao");

    if (status === 401 && config && !config._retry && !skip) {
      config._retry = true;
      try {
        await refreshTokens();
      } catch (refreshError) {
        throw toApiHttpError(refreshError);
      }
      return apiClient(config);
    }

    throw toApiHttpError(error);
  },
);

export async function setAccessToken(token: string) {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
}

export async function clearAccessToken() {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken() {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function setRefreshToken(token: string) {
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
}

export async function clearRefreshToken() {
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

/** 로그인/로그아웃/탈퇴에서 두 토큰을 함께 정리할 때 사용. */
export async function clearTokens() {
  await Promise.all([clearAccessToken(), clearRefreshToken()]);
}

export function getAccessTokenFromResponse(res: AxiosResponse): string | null {
  const auth = res.headers.authorization ?? res.headers.Authorization;
  return typeof auth === "string" ? auth.replace(/^Bearer\s+/i, "") : null;
}

/** 응답에서 액세스토큰, 리프레시토큰을 꺼내 저장하는 공용 함수
 * 서버가 refresh를 매번 새로 발급해주므로 둘 다 온 경우만 저장한다.(옛 refresh가 남으면 다음 재발급 실패!)
 */
export async function saveTokensFromResponse(
  res: AxiosResponse<{ refreshToken?: string }>,
) {
  const access = getAccessTokenFromResponse(res);
  const refreshToken = res.data?.refreshToken;
  if (!access || !refreshToken) {
    throw new ApiHttpError(0, "응답에 토큰이 없어요.");
  }
  await setAccessToken(access);
  await setRefreshToken(refreshToken);
}
