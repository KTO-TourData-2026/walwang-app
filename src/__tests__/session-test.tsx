import { login as kakaoSdkLogin } from "@react-native-kakao/user";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import {
  alerts,
  expectPath,
  openApp,
  pathname,
  press,
  pressAlertButton,
  settle,
  toasts,
  type,
} from "./helpers/app";
import {
  me,
  needsToken,
  profile,
  serveMainTabs,
  signIn,
  slice,
  storeCard,
  storeDetail,
  tokenReply,
  tokens,
} from "./helpers/fixtures";
import {
  callsTo,
  clearCalls,
  deferred,
  fail,
  offline,
  on,
  reply,
} from "./helpers/server";
import { secureStorage } from "./helpers/storage";

const EXPIRED = "로그인이 만료됐어요. 다시 로그인해주세요.";

const fillLogin = async () => {
  await screen.findByPlaceholderText("name@email.com");
  type("name@email.com", "me@test.com");
  type("비밀번호를 입력해주세요", "password1");
};

beforeEach(() => {
  secureStorage.set("walwang.onboardingSeen", "true");
  serveMainTabs();
});

describe("KAN-169 1. 기본 동작", () => {
  test("이메일 로그인하면 지도·저장·마이 화면이 보인다", async () => {
    on("POST /user/login", tokenReply("access-1", "refresh-1"));
    openApp("/login");
    await fillLogin();
    await press("로그인");

    await expectPath("/map");
    expect(tokens()).toEqual({ access: "access-1", refresh: "refresh-1" });
    expect(await screen.findAllByTestId("map-marker")).toHaveLength(2);

    await press("저장");
    expect(await screen.findByText("저장한 장소가 없어요")).toBeOnTheScreen();
    await press("마이");
    expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
  });

  test("카카오 로그인하면 지도로 이동한다", async () => {
    jest
      .mocked(kakaoSdkLogin)
      .mockResolvedValue({ accessToken: "kakao" } as never);
    on(
      "POST /user/oauth/kakao",
      tokenReply("access-1", "refresh-1", { result: "LOGIN" }),
    );
    openApp("/login");
    await press("카카오 로그인");

    await expectPath("/map");
    expect(callsTo("POST /user/oauth/kakao")[0].body).toEqual({
      kakaoAccessToken: "kakao",
    });
    expect(tokens().refresh).toBe("refresh-1");
  });

  test("저장된 토큰이 있으면 앱을 켤 때 지도로 간다", async () => {
    signIn();
    openApp("/");
    await expectPath("/map");
  });

  test("토큰이 없으면 앱을 켤 때 지도로 가지 않는다", async () => {
    openApp("/");
    await waitFor(() =>
      expect(["/login", "/onboarding"]).toContain(pathname()),
    );
  });

  test("로그아웃하면 로그인 화면으로 가고 다시 로그인할 수 있다", async () => {
    signIn();
    on("POST /user/logout", reply());
    on("POST /user/login", tokenReply("access-2", "refresh-2"));
    openApp("/my");
    await press("로그아웃");
    await pressAlertButton("로그아웃");

    await expectPath("/login");
    expect(toasts()).toEqual(["로그아웃됐어요!"]);
    expect(tokens()).toEqual({ access: null, refresh: null });

    await fillLogin();
    await press("로그인");
    await expectPath("/map");
  });

  test("탈퇴하면 토큰을 지우고 로그인 화면으로 간다", async () => {
    signIn();
    on("DELETE /user/me", reply());
    openApp("/my");
    await press("회원 탈퇴");
    await pressAlertButton("탈퇴");

    await expectPath("/login");
    expect(tokens()).toEqual({ access: null, refresh: null });
  });
});

describe("KAN-169 2. 토큰 재발급과 세션 만료", () => {
  const expireAll = () => {
    for (const path of [
      "/stores",
      "/user/me",
      "/user/me/passport",
      "/user/store",
      "/user/me/saved-courses",
      "/stores/s1",
      "/stores/s1/reviews",
    ]) {
      on(`GET ${path}`, fail(401));
    }
    on("POST /user/reissue", fail(401));
  };

  test("액세스 토큰만 만료되면 한 번만 재발급하고 데이터를 보여준다", async () => {
    signIn("old", "refresh-1");
    on("GET /user/me", needsToken("new", me()));
    on("GET /user/me/passport", needsToken("new", []));
    on("POST /user/reissue", tokenReply("new", "refresh-2"));
    openApp("/my");

    expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
    expect(pathname()).toBe("/my");
    expect(callsTo("POST /user/reissue")).toHaveLength(1);
    expect(tokens()).toEqual({ access: "new", refresh: "refresh-2" });
  });

  test("리프레시까지 만료되면 로그인 화면으로 가고 안내는 한 번만 뜬다", async () => {
    signIn();
    expireAll();
    openApp("/my");

    await expectPath("/login");
    await settle();
    expect(toasts()).toEqual([EXPIRED]);
    expect(tokens()).toEqual({ access: null, refresh: null });
  });

  test.each(["/store/s1", "/review/s1/result"])(
    "%s에서 만료되면 뒤로가기로 이전 화면이 나오지 않는다",
    async (path) => {
      signIn();
      openApp("/map");
      await screen.findAllByTestId("map-marker");
      act(() => router.push("/recommend/keywords"));
      expireAll();
      act(() => router.push(path as "/map"));

      await expectPath("/login");
      expect(router.canGoBack()).toBe(false);
    },
  );

  test("만료 뒤 다른 계정으로 로그인하면 이전 계정 정보가 보이지 않는다", async () => {
    signIn();
    openApp("/my");
    expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
    expireAll();
    act(() => router.push("/store/s1"));
    await expectPath("/login");

    serveMainTabs();
    const next = deferred();
    on("GET /user/me", next.handler);
    on("POST /user/login", tokenReply("access-2", "refresh-2"));
    await fillLogin();
    await press("로그인");
    await expectPath("/map");
    expect(await screen.findAllByTestId("map-marker")).toHaveLength(2);
    await press("마이");
    await settle();
    expect(screen.queryByText("왈왕이")).toBeNull();

    next.resolve(reply(me({ nickname: "새계정" })));
    expect(await screen.findByText("새계정")).toBeOnTheScreen();
  });

  test("만료 뒤 다시 로그인하면 지도·저장·마이 화면이 보인다", async () => {
    signIn();
    openApp("/saved");
    expect(await screen.findByText("저장한 장소가 없어요")).toBeOnTheScreen();
    expireAll();
    act(() => router.push("/store/s1"));
    await expectPath("/login");

    serveMainTabs();
    on("GET /user/store", reply([storeCard("saved-1")]));
    on("POST /user/login", tokenReply("access-2", "refresh-2"));
    await fillLogin();
    await press("로그인");
    await expectPath("/map");
    expect(await screen.findAllByTestId("map-marker")).toHaveLength(2);
    await press("저장");
    expect(await screen.findByText("가게 saved-1")).toBeOnTheScreen();
    await press("마이");
    expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
  });

  test("만료된 상태에서 로그아웃하면 만료 안내 없이 한 번만 이동한다", async () => {
    signIn();
    openApp("/my");
    await screen.findByText("왈왕이");
    on("POST /user/logout", fail(401));
    on("POST /user/reissue", fail(401));
    await press("로그아웃");
    await pressAlertButton("로그아웃");

    await expectPath("/login");
    await settle();
    expect(toasts()).toEqual(["로그아웃됐어요!"]);
  });

  test("액세스 토큰만 만료된 상태의 로그아웃은 새 리프레시 토큰으로 다시 요청한다", async () => {
    signIn();
    openApp("/my");
    await screen.findByText("왈왕이");
    let count = 0;
    on("POST /user/logout", () => (count++ === 0 ? fail(401) : reply()));
    on("POST /user/reissue", tokenReply("access-2", "refresh-2"));
    await press("로그아웃");
    await pressAlertButton("로그아웃");

    await expectPath("/login");
    expect(callsTo("POST /user/logout").map((call) => call.body)).toEqual([
      { refreshToken: "refresh-1" },
      { refreshToken: "refresh-2" },
    ]);
    expect(tokens()).toEqual({ access: null, refresh: null });
  });

  test.each([
    ["네트워크 오류", offline],
    ["서버 오류", () => fail(500)],
  ])(
    "재발급 중 %s가 나면 로그인을 유지하고 다시 조회된다",
    async (_name, failure) => {
      signIn("old", "refresh-1");
      on("GET /user/me", needsToken("new", me()));
      on("GET /user/me/passport", needsToken("new", []));
      on("POST /user/reissue", failure);
      openApp("/my");

      expect(
        await screen.findByText("프로필을 불러오지 못했어요"),
      ).toBeOnTheScreen();
      expect(pathname()).toBe("/my");
      expect(tokens()).toEqual({ access: "old", refresh: "refresh-1" });

      on("POST /user/reissue", tokenReply("new", "refresh-2"));
      fireEvent.press(
        (await screen.findAllByRole("button", { name: "다시 시도" }))[0],
      );
      expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
    },
  );
});

describe("KAN-169 3. 프로필 편집", () => {
  const openEdit = async () => {
    signIn();
    openApp("/my/edit-profile");
    await screen.findByPlaceholderText("현재 비밀번호");
  };
  const fillPassword = async () => {
    type("현재 비밀번호", "old-password");
    type("8자 이상", "new-password");
    type("새 비밀번호 확인", "new-password");
    await settle();
  };

  test("현재 비밀번호가 틀리면 입력 칸 아래에 안내한다", async () => {
    await openEdit();
    on("PATCH /user/me", fail(400));
    await fillPassword();
    await press("저장");
    expect(
      await screen.findByText("현재 비밀번호가 올바르지 않아요."),
    ).toBeOnTheScreen();
    expect(alerts()).toEqual([]);
  });

  test("비밀번호를 바꾸면 새 토큰을 저장해 다음 조회에 쓴다", async () => {
    signIn();
    openApp("/my");
    await screen.findByText("왈왕이");
    act(() => router.push("/my/edit-profile"));
    await screen.findByPlaceholderText("현재 비밀번호");
    on("PATCH /user/me", tokenReply("access-2", "refresh-2"));
    await fillPassword();
    clearCalls();
    await press("저장");

    await expectPath("/my");
    expect(callsTo("PATCH /user/me")[0].body).toEqual({
      nickname: "왈왕이",
      pastPassword: "old-password",
      newPassword: "new-password",
    });
    expect(tokens()).toEqual({ access: "access-2", refresh: "refresh-2" });
    await waitFor(() =>
      expect(callsTo("GET /user/me").length).toBeGreaterThan(0),
    );
    expect(callsTo("GET /user/me").at(-1)?.headers.Authorization).toBe(
      "Bearer access-2",
    );
  });

  test("닉네임을 중복 확인하고 저장한다", async () => {
    signIn();
    openApp("/my");
    await screen.findByText("왈왕이");
    act(() => router.push("/my/edit-profile"));
    await screen.findByPlaceholderText("2~10자");
    on("GET /user/check-nickname", reply());
    on("PATCH /user/me", tokenReply("access-2", "refresh-2"));
    type("2~10자", "새이름");
    await settle();
    await press("중복 확인");
    expect(
      await screen.findByText("사용 가능한 닉네임이에요."),
    ).toBeOnTheScreen();
    await press("저장");
    await waitFor(() => expect(callsTo("PATCH /user/me")).toHaveLength(1));
    expect(callsTo("PATCH /user/me")[0].body).toEqual({ nickname: "새이름" });
    await waitFor(() => expect(toasts()).toContain("변경사항을 저장했어요."));
  });

  test("저장 중 세션이 만료되면 로그인 화면으로 가고 저장 실패 알림은 없다", async () => {
    await openEdit();
    on("PATCH /user/me", fail(401));
    on("POST /user/reissue", fail(401));
    await fillPassword();
    await press("저장");
    await expectPath("/login");
    expect(alerts()).toEqual([]);
    expect(toasts()).toEqual([EXPIRED]);
  });
});

describe("KAN-169 4. 에러 안내", () => {
  test.each([
    ["네트워크 오류", offline, "네트워크 상태를 확인한 뒤 다시 시도해주세요."],
    [
      "서버 오류",
      () => fail(500, "Internal"),
      "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요.",
    ],
  ])("로그인 중 %s를 안내한다", async (_name, failure, message) => {
    on("POST /user/login", failure);
    openApp("/login");
    await fillLogin();
    await press("로그인");
    await waitFor(() =>
      expect(alerts()).toEqual([{ title: "로그인 실패", message }]),
    );
  });

  test("비밀번호가 틀리면 화면에 안내하고 재발급하지 않는다", async () => {
    on("POST /user/login", fail(401));
    openApp("/login");
    await fillLogin();
    await press("로그인");
    expect(
      await screen.findByText("이메일 또는 비밀번호가 올바르지 않아요."),
    ).toBeOnTheScreen();
    expect(callsTo("POST /user/reissue")).toHaveLength(0);
  });

  test("가게 상세 조회가 끊기면 에러 화면이 나오고 재시도하면 조회된다", async () => {
    signIn();
    on("GET /stores/s1", offline);
    openApp("/store/s1");
    expect(
      await screen.findByText("가게 정보를 불러오지 못했어요"),
    ).toBeOnTheScreen();
    on("GET /stores/s1", reply(storeDetail()));
    await press("다시 시도");
    expect(await screen.findByText("멍멍카페")).toBeOnTheScreen();
  });

  test("마이 조회가 끊기면 에러 화면이 나오고 재시도하면 조회된다", async () => {
    signIn();
    on("GET /user/me", offline);
    openApp("/my");
    expect(
      await screen.findByText("프로필을 불러오지 못했어요"),
    ).toBeOnTheScreen();
    on("GET /user/me", reply(me()));
    await press("다시 시도");
    expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
  });

  test("지도 핀은 조회한 가게 수만큼 나온다", async () => {
    signIn();
    on("GET /stores", reply([storeCard("a")]));
    openApp("/map");
    expect(await screen.findAllByTestId("map-marker")).toHaveLength(1);
  });

  test("없는 회원의 프로필은 볼 수 없다고 안내한다", async () => {
    signIn();
    on("GET /users/u1", fail(404));
    openApp("/user/u1");
    expect(await screen.findByText("프로필을 볼 수 없어요")).toBeOnTheScreen();
  });

  test("비공개 여권(403)은 여권 자리에만 안내한다", async () => {
    signIn();
    on("GET /users/u1", reply(profile()));
    on("GET /users/u1/passport", fail(403));
    on("GET /users/u1/reviews", reply(slice([])));
    openApp("/user/u1");
    expect(
      await screen.findByText("공개되지 않은 여권이에요"),
    ).toBeOnTheScreen();
    expect(screen.getByText("초코")).toBeOnTheScreen();
  });

  test("해시태그 찾기 중 네트워크가 끊기면 안내한다", async () => {
    const placeholder = "예) 조용하고 마당이 넓은 곳이었으면 좋겠어요";
    signIn();
    on("POST /search/parse", offline);
    openApp("/recommend/keywords");
    await screen.findByPlaceholderText(placeholder);
    type(placeholder, "조용한 곳");
    await press("해시태그 찾기");
    expect(
      await screen.findByText(/네트워크 상태를 확인한 뒤 다시 시도해주세요/),
    ).toBeOnTheScreen();
  });
});
