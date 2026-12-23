import { ApiHttpError } from "@/api/http-error";

export function isKakaoCancelled(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "Cancelled"
  );
}

export function kakaoErrorMessage(error: unknown): string {
  return error instanceof ApiHttpError
    ? error.message
    : "카카오 인증 중 문제가 생겼어요. 잠시 후 다시 시도해주세요.";
}
