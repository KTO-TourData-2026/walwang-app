import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Image } from "expo-image";
import { renderRouter } from "expo-router/testing-library";
import { Dog } from "lucide-react-native";
import { Alert, ToastAndroid } from "react-native";

import { Passport } from "@/components/my/passport";

/** 실제 라우트(src/app) 전체를 띄우고 주소로 화면을 연다. */
export function openApp(initialUrl: string) {
  return renderRouter("./src/app", { initialUrl });
}

export const pathname = () =>
  (screen as unknown as { getPathname: () => string }).getPathname();

export async function expectPath(path: string) {
  await waitFor(() => expect(pathname()).toBe(path));
}

export const toasts = () =>
  jest.mocked(ToastAndroid.show).mock.calls.map(([message]) => message);

export const alerts = () =>
  jest
    .mocked(Alert.alert)
    .mock.calls.map(([title, message]) => ({ title, message }));

/** 마지막으로 뜬 확인창의 버튼을 누른다. */
export async function pressAlertButton(text: string) {
  const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
  const button = buttons?.find((item) => item.text === text);
  if (!button) {
    throw new Error(`확인창에 [${text}] 버튼이 없어요`);
  }
  await act(async () => {
    await button.onPress?.();
  });
}

export async function press(label: string | RegExp) {
  fireEvent.press(await screen.findByRole("button", { name: label }));
}

/** 목록 행 안의 버튼. 역할로 찾으면 바깥 행까지 함께 잡혀 라벨로 찾는다. */
export async function pressInRow(label: string) {
  fireEvent.press(await screen.findByLabelText(label));
}

export function type(placeholder: string, text: string) {
  fireEvent.changeText(screen.getByPlaceholderText(placeholder), text);
}

/** 이미 보낸 요청과 화면 갱신이 끝날 때까지 기다린다. */
export async function settle(ms = 50) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

export const button = (name: string | RegExp) =>
  screen.getByRole("button", { name });

/** 테스트 환경은 크기를 재지 않아, 폭을 알아야 그려지는 여권에 폭을 알려준다. */
export async function layoutPassport() {
  const passport = await waitFor(() => screen.UNSAFE_getByType(Passport));
  const frame = passport.findAll(
    (node) => typeof node.type === "string" && node.props.onLayout,
  )[0];
  fireEvent(frame, "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 260 } },
  });
}

export const dogIcons = () => screen.UNSAFE_queryAllByType(Dog).length;

/** 주소가 uri인 이미지의 불러오기를 실패시킨다. */
export function failImage(uri: string) {
  const image = screen
    .UNSAFE_getAllByType(Image)
    .find((node) => (node.props.source as { uri?: string })?.uri === uri);
  if (!image) {
    throw new Error(`이미지가 없어요: ${uri}`);
  }
  act(() => image.props.onError({ error: "failed" }));
}
