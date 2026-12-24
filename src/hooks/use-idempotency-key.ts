import { useRef } from "react";

import { uuid } from "expo-modules-core";

type StoredKey = { content: string; key: string };
type SharedScope = "review" | "course";

const sharedKeys = new Map<SharedScope, StoredKey>();

/** 삭제한 뒤 같은 내용을 다시 저장하면 이전 성공 응답이 돌아오므로, 삭제할 때도 버린다. */
export function clearSharedIdempotencyKey(scope: SharedScope) {
  sharedKeys.delete(scope);
}

/**
 * 중복 처리를 막는 `Idempotency-Key`. 서버는 같은 키에 첫 성공 응답을 그대로 돌려준다.
 * 그래서 실패 후 같은 내용을 다시 보낼 때만 키를 재사용하고, 성공하면 clearKey로 버린다.
 * scope를 넘기면 화면을 나갔다 와도 키를 유지한다.
 */
export function useIdempotencyKey(scope?: SharedScope) {
  const lastRef = useRef<StoredKey | null>(null);

  const getKey = (input: unknown): string => {
    const content = JSON.stringify(input);
    const last = scope ? sharedKeys.get(scope) : lastRef.current;
    if (last?.content === content) {
      return last.key;
    }
    const next = { content, key: uuid.v4() };
    if (scope) {
      sharedKeys.set(scope, next);
    } else {
      lastRef.current = next;
    }
    return next.key;
  };

  const clearKey = () => {
    if (scope) {
      clearSharedIdempotencyKey(scope);
    } else {
      lastRef.current = null;
    }
  };

  return { getKey, clearKey };
}
