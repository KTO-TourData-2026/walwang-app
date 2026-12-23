import { ApiHttpError, toUserMessage } from "@/api/http-error";

// 차단 여부가 드러나지 않도록 404는 없는 회원과 같은 문구를 쓴다.
export function friendErrorMessage(error: unknown): string {
  const status = error instanceof ApiHttpError ? error.status : null;
  switch (status) {
    case 404:
      return "사용자를 찾을 수 없어요.";
    case 409:
      return "이미 친구이거나 처리된 요청이에요.";
    case 429:
      return "요청이 너무 많아요. 나중에 다시 시도해주세요.";
    default:
      return toUserMessage(error);
  }
}
