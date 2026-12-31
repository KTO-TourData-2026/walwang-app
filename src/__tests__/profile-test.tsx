import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ImageManipulator } from "expo-image-manipulator";
import { router } from "expo-router";
import { Alert } from "react-native";

import {
  alerts,
  button,
  dogIcons,
  expectPath,
  failImage,
  layoutPassport,
  openApp,
  pathname,
  press,
  pressAlertButton,
  settle,
  toasts,
} from "./helpers/app";
import {
  me,
  myReview,
  profile,
  serveMainTabs,
  signIn,
  slice,
  stamp,
  storeReview,
} from "./helpers/fixtures";
import { callsTo, deferred, fail, offline, on, reply } from "./helpers/server";

const serveProfile = (patch: Parameters<typeof profile>[0] = {}) => {
  on("GET /users/u1", reply(profile(patch)));
  on("GET /users/u1/passport", reply(slice([])));
  on("GET /users/u1/reviews", reply(slice([])));
};

beforeEach(() => {
  serveMainTabs();
  signIn();
});

describe("KAN-136 응답에 새 필드가 없을 때", () => {
  test("사진·공개 범위가 없으면 강아지 아이콘과 비공개로 처리한다", async () => {
    const {
      profileImageUrl: _image,
      profileVisibility: _visibility,
      ...old
    } = me();
    on("GET /user/me", reply(old));
    openApp("/my/edit-profile");
    await screen.findByText("여권 공개 범위");
    expect(dogIcons()).toBe(1);
    expect(button("비공개")).toBeSelected();
    expect(button("전체 공개")).not.toBeSelected();
  });

  test("리뷰에 author가 없으면 사용자를 눌러도 이동하지 않는다", async () => {
    const { author: _author, ...old } = storeReview("1");
    on("GET /stores/s1/reviews", reply([old, storeReview("2")]));
    serveProfile();
    openApp("/store/s1/reviews");
    fireEvent.press(await screen.findByText(/^작성자1/));
    await settle();
    expect(pathname()).toBe("/store/s1/reviews");

    fireEvent.press(screen.getByText(/^작성자2/));
    await expectPath("/user/u2");
  });
});

describe("KAN-136 친구 아이콘", () => {
  test("친구 아이콘은 눌리지 않고, 요청됨은 안내만 나온다", async () => {
    serveProfile({ relation: "FRIEND" });
    openApp("/user/u1");
    expect(await screen.findByRole("button", { name: "친구" })).toBeDisabled();
    fireEvent.press(button("친구"));
    await settle();
    expect(toasts()).toEqual([]);

    on(
      "GET /users/u2",
      reply(profile({ userId: "u2", relation: "REQUESTED" })),
    );
    on("GET /users/u2/passport", reply(slice([])));
    on("GET /users/u2/reviews", reply(slice([])));
    act(() => router.push("/user/u2"));
    await press("친구 요청됨");
    await settle();
    expect(toasts()).toEqual(["친구 요청 수락을 기다리고 있어요."]);
    expect(callsTo("POST /friends/requests")).toHaveLength(0);
  });
});

describe("KAN-136 조회 실패", () => {
  test("여권 403은 여권 자리만, 프로필 404는 화면 전체를 안내한다", async () => {
    serveProfile();
    on("GET /users/u1/passport", fail(403));
    on("GET /users/u1/reviews", reply(slice([myReview("r1")])));
    openApp("/user/u1");
    expect(
      await screen.findByText("공개되지 않은 여권이에요"),
    ).toBeOnTheScreen();
    expect(screen.getByText("초코")).toBeOnTheScreen();
    expect(await screen.findByText("리뷰한 가게 r1")).toBeOnTheScreen();

    on("GET /users/u2", fail(404));
    act(() => router.push("/user/u2"));
    expect(await screen.findByText("프로필을 볼 수 없어요")).toBeOnTheScreen();
  });

  test.each([
    ["404", () => fail(404), 1],
    ["403", () => fail(403), 1],
    ["500", () => fail(500), 2],
    ["네트워크 오류", offline, 2],
  ])("프로필 조회가 %s이면 재요청 횟수가 맞다", async (_n, failure, count) => {
    on("GET /users/u1", failure);
    openApp("/user/u1");
    await screen.findByText(/프로필을 (볼 수 없어요|불러오지 못했어요)/);
    await settle();
    expect(callsTo("GET /users/u1")).toHaveLength(count);
  });

  test.each([
    ["403", () => fail(403), 1],
    ["404", () => fail(404), 1],
    ["500", () => fail(500), 2],
  ])("여권 조회가 %s이면 재요청 횟수가 맞다", async (_name, failure, count) => {
    serveProfile();
    on("GET /users/u1/passport", failure);
    openApp("/user/u1");
    await screen.findByText(/공개되지 않은 여권|여권을 불러오지 못했어요/);
    await settle();
    expect(callsTo("GET /users/u1/passport")).toHaveLength(count);
  });
});

describe("KAN-136 여러 페이지", () => {
  test("여권 도장을 마지막 페이지까지 불러온다", async () => {
    serveProfile();
    on("GET /users/u1/passport", ({ params }) =>
      reply(slice([stamp(`p${params.page}`)], Number(params.page) < 2)),
    );
    openApp("/user/u1");
    await layoutPassport();
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "도장" }).length).toBe(3),
    );
    expect(
      callsTo("GET /users/u1/passport").map((call) => call.params.page),
    ).toEqual([0, 1, 2]);
  });

  test("리뷰를 마지막 페이지까지 이어서 불러온다", async () => {
    serveProfile({ canView: false });
    on("GET /users/u1/reviews", ({ params }) =>
      reply(slice([myReview(`r${params.page}`)], Number(params.page) < 2)),
    );
    openApp("/user/u1");
    for (const page of [0, 1, 2]) {
      const row = await screen.findByText(`리뷰한 가게 r${page}`);
      fireEvent(row, "endReached");
    }
    await settle();
    expect(
      callsTo("GET /users/u1/reviews").map((call) => call.params.page),
    ).toEqual([0, 1, 2]);
  });
});

describe("KAN-136 내 프로필 설정", () => {
  const SETTINGS = "PATCH /user/me/settings";

  test("공개 범위 확인창에서 취소하면 그대로다", async () => {
    openApp("/my/edit-profile");
    await press("전체 공개");
    expect(alerts()[0].title).toBe("여권 공개 범위");
    await pressAlertButton("취소");
    await settle();
    expect(callsTo(SETTINGS)).toHaveLength(0);
    expect(button("비공개")).toBeSelected();
  });

  test("공개 범위 저장에 실패하면 원래 값으로 돌아간다", async () => {
    const settings = deferred();
    on(SETTINGS, settings.handler);
    openApp("/my/edit-profile");
    await press("전체 공개");
    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    act(() => {
      buttons?.find(({ text }) => text === "변경")?.onPress?.();
    });
    await waitFor(() => expect(button("전체 공개")).toBeSelected());
    settings.resolve(fail(500));
    await waitFor(() => expect(button("비공개")).toBeSelected());
    expect(button("전체 공개")).not.toBeSelected();
    expect(alerts().at(-1)?.title).toBe("공개 범위 변경 실패");
  });

  test("사진 변환에 실패하면 올리지 않고 안내한다", async () => {
    jest.mocked(ImageManipulator.manipulate).mockImplementationOnce(() => {
      throw new Error("decode failed");
    });
    openApp("/my/edit-profile");
    await press("프로필 사진 등록");
    await waitFor(() =>
      expect(alerts()).toEqual([
        {
          title: "사진 등록 실패",
          message: "사용할 수 없는 사진이에요. 다른 사진을 골라주세요.",
        },
      ]),
    );
    expect(callsTo("PUT /user/me/profile-image")).toHaveLength(0);
  });

  test("프로필 사진을 불러오지 못하면 강아지 아이콘이 나온다", async () => {
    const url = "https://img.test/me.jpg";
    on("GET /user/me", reply(me({ profileImageUrl: url })));
    openApp("/my/edit-profile");
    await screen.findByRole("button", { name: "프로필 사진 편집" });
    expect(dogIcons()).toBe(0);
    failImage(url);
    expect(dogIcons()).toBe(1);
  });
});
