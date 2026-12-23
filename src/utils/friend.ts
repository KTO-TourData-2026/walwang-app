import { toUserMessage } from "@/api/http-error";

// 차단 여부가 드러나지 않도록 404는 없는 회원과 같은 문구를 쓴다.
export function friendErrorMessage(error: unknown): string {
  return toUserMessage(error, {
    404: "사용자를 찾을 수 없어요.",
    409: "이미 친구이거나 처리된 요청이에요.",
    429: "요청이 너무 많아요. 나중에 다시 시도해주세요.",
  });
}
