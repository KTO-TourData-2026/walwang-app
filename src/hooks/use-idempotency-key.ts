import { useRef } from "react";

import { uuid } from "expo-modules-core";

/**
 * 중복 처리를 막는 `Idempotency-Key`. 서버는 같은 키에 첫 성공 응답을 그대로 돌려준다.
 * 그래서 실패 후 같은 내용을 다시 보낼 때만 키를 재사용하고, 성공하면 clearKey로 버린다.
 */
export function useIdempotencyKey() {
  const lastRef = useRef<{ content: string; key: string } | null>(null);

  const getKey = (input: unknown): string => {
    const content = JSON.stringify(input);
    const last = lastRef.current;
    if (last?.content === content) {
      return last.key;
    }
    const key = uuid.v4();
    lastRef.current = { content, key };
    return key;
  };

  const clearKey = () => {
    lastRef.current = null;
  };

  return { getKey, clearKey };
}
