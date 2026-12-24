import { ToastAndroid } from "react-native";

import {
  SessionExpiredError,
  toUserMessage,
  type StatusMessages,
} from "@/api/http-error";

/**
 * 실패 토스트. messages에 있는 상태 코드는 그 문구만, 나머지는 failure 뒤에 원인을 붙여 보여준다.
 * 세션 만료는 루트 레이아웃이 안내하므로 띄우지 않는다.
 */
export function showErrorToast(
  error: unknown,
  failure: string,
  messages: StatusMessages = {},
) {
  if (error instanceof SessionExpiredError) {
    return;
  }
  ToastAndroid.show(
    toUserMessage(error, messages, `${failure} `),
    ToastAndroid.LONG,
  );
}
