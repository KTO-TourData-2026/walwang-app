import axios from "axios";

/**
 * 앱 전역 공통 API 에러. 화면/훅은 이 타입만 보고 상태코드·메시지로 분기한다.
 * 서버는 body에 정확한 에러 메시지를 담아준다(명세 공통 규약).
 */
export class ApiHttpError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.data = data;
  }
}

/** 응답을 받지 못한 실패(연결 끊김·타임아웃). */
export class NetworkError extends ApiHttpError {
  constructor() {
    super(0, "네트워크 상태를 확인한 뒤 다시 시도해주세요.");
    this.name = "NetworkError";
  }
}

/** 재발급까지 거절돼 다시 로그인해야 하는 상태. 안내와 화면 이동은 루트 레이아웃이 맡는다. */
export class SessionExpiredError extends ApiHttpError {
  constructor() {
    super(401, "로그인이 만료됐어요. 다시 로그인해주세요.");
    this.name = "SessionExpiredError";
  }
}

const UNKNOWN_ERROR_MESSAGE =
  "요청을 처리하지 못했어요. 잠시 후 다시 시도해주세요.";

/** axios 에러 → ApiHttpError로 정규화. 응답 인터셉터에서 사용한다. */
export function toApiHttpError(error: unknown): ApiHttpError {
  if (error instanceof ApiHttpError) {
    return error;
  }
  // eslint-disable-next-line import/no-named-as-default-member
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new NetworkError();
    }
    const { status, data } = error.response;
    const body = data as { message?: string } | undefined;
    return new ApiHttpError(
      status,
      body?.message ?? UNKNOWN_ERROR_MESSAGE,
      data,
    );
  }
  return new ApiHttpError(0, UNKNOWN_ERROR_MESSAGE);
}

export function hasStatus(
  error: unknown,
  status: number,
): error is ApiHttpError {
  return error instanceof ApiHttpError && error.status === status;
}

export function isClientError(error: unknown): error is ApiHttpError {
  return (
    error instanceof ApiHttpError && error.status >= 400 && error.status < 500
  );
}

function isServerError(error: unknown): error is ApiHttpError {
  return error instanceof ApiHttpError && error.status >= 500;
}

/** 같은 요청을 다시 보내면 성공할 수 있는 실패인지. */
export function isRetryableError(error: unknown): boolean {
  return error instanceof NetworkError || isServerError(error);
}

/** 상태 코드별 안내 문구. 기능마다 다르게 안내할 코드만 넣는다. */
export type StatusMessages = Partial<Record<number, string>>;

/** messages에 있는 상태 코드면 그 문구를, 없으면 prefix 뒤에 공통 문구를 붙여 돌려준다. */
export function toUserMessage(
  error: unknown,
  messages: StatusMessages = {},
  prefix = "",
): string {
  const custom =
    error instanceof ApiHttpError ? messages[error.status] : undefined;
  return custom ?? `${prefix}${commonMessage(error)}`;
}

function commonMessage(error: unknown): string {
  if (isServerError(error)) {
    return "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요.";
  }
  return error instanceof ApiHttpError ? error.message : UNKNOWN_ERROR_MESSAGE;
}
