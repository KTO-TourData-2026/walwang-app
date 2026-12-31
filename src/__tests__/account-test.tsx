import { login as kakaoSdkLogin } from "@react-native-kakao/user";
import { screen, waitFor } from "@testing-library/react-native";

import { alerts, openApp, press, settle, toasts, type } from "./helpers/app";
import { me, serveMainTabs, signIn } from "./helpers/fixtures";
import { callsTo, fail, on, reply } from "./helpers/server";

beforeEach(() => {
  serveMainTabs();
});

describe("KAN-144 카카오 연동", () => {
  const ROUTE = "POST /user/me/social/kakao";

  beforeEach(() => signIn());

  test("다른 회원에 연결된 카카오 계정이면 안내한다", async () => {
    const message = "이미 다른 회원에 연결된 카카오 계정입니다.";
    jest
      .mocked(kakaoSdkLogin)
      .mockResolvedValue({ accessToken: "kakao" } as never);
    on(ROUTE, fail(409, message));
    openApp("/my/edit-profile");
    await press("카카오 계정 연동");
    await waitFor(() =>
      expect(alerts()).toEqual([{ title: "카카오 연동 실패", message }]),
    );
  });

  test("카카오 로그인 창을 닫으면 에러가 나오지 않는다", async () => {
    jest
      .mocked(kakaoSdkLogin)
      .mockRejectedValue(
        Object.assign(new Error("user cancelled"), { code: "Cancelled" }),
      );
    openApp("/my/edit-profile");
    await press("카카오 계정 연동");
    await waitFor(() => expect(kakaoSdkLogin).toHaveBeenCalled());
    await settle();
    expect(alerts()).toEqual([]);
    expect(toasts()).toEqual([]);
    expect(callsTo(ROUTE)).toHaveLength(0);
  });

  test("카카오 회원에게는 연동·해제와 비밀번호 변경이 없다", async () => {
    on("GET /user/me", reply(me({ loginType: "KAKAO", kakaoLinked: true })));
    openApp("/my/edit-profile");
    expect(await screen.findByText("카카오 계정 이메일")).toBeOnTheScreen();
    expect(screen.queryByText("카카오 계정 연동")).toBeNull();
    expect(screen.queryByLabelText("카카오 연동 해제")).toBeNull();
    expect(screen.queryByText("비밀번호 변경")).toBeNull();
    expect(screen.queryByPlaceholderText("현재 비밀번호")).toBeNull();
  });
});

describe("KAN-144 비밀번호 재설정", () => {
  const SEND = "POST /user/password-reset/send";
  const requestCode = async () => {
    openApp("/password-reset");
    await screen.findByPlaceholderText("name@email.com");
    type("name@email.com", "me@test.com");
    await press("코드 받기");
  };

  test("틀리거나 만료된 코드면 코드 입력 칸 아래에 안내한다", async () => {
    on(SEND, reply());
    on("POST /user/password-reset/confirm", fail(400));
    await requestCode();
    await screen.findByPlaceholderText("메일로 받은 6자리 숫자");
    type("메일로 받은 6자리 숫자", "123456");
    type("8~64자", "new-password");
    type("새 비밀번호 확인", "new-password");
    await settle();
    await press("비밀번호 변경");
    expect(
      await screen.findByText(
        "코드가 올바르지 않거나 만료됐어요. 다시 확인하거나 재전송해주세요.",
      ),
    ).toBeOnTheScreen();
    expect(alerts()).toEqual([]);
  });

  test("1분 안에 다시 요청하면(429) 서버 안내를 입력 칸 아래에 보여준다", async () => {
    const message = "잠시 후 다시 요청해주세요.";
    on(SEND, reply());
    await requestCode();
    await screen.findByRole("button", { name: "재전송" });
    on(SEND, fail(429, message));
    await press("재전송");
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(callsTo(SEND)).toHaveLength(2);
    expect(alerts()).toEqual([]);
  });
});
