import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { FlatList } from "react-native";

import type { UserRelation } from "@/types/profile";

import {
  alerts,
  button,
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
  CREATED_AT,
  me,
  profile,
  serveMainTabs,
  signIn,
  slice,
  storeReview,
} from "./helpers/fixtures";
import { callsTo, deferred, fail, offline, on, reply } from "./helpers/server";

const SEND = "POST /friends/requests";
const REQUESTS = "GET /friends/requests";
const FIND = "GET /users/by-friend-code/CODE1";
const CODE_INPUT = "친구 코드를 입력해주세요";

const user = (id: string, nickname = `사용자${id}`) => ({
  userId: id,
  nickname,
  profileImageUrl: null,
});
const friend = (id: string) => ({
  ...user(id),
  stampCount: 1,
  friendsSince: CREATED_AT,
});
const request = (id: string) => ({
  requestId: `q${id}`,
  user: user(id),
  createdAt: CREATED_AT,
});
const blocked = (id: string) => ({
  userId: id,
  nickname: `사용자${id}`,
  blockedAt: CREATED_AT,
});

/** 요청·수락·차단이 다음 조회에 반영되는 서버. */
function serveFriends(initial: Partial<{ relation: UserRelation }> = {}) {
  const state = {
    relation: "NONE" as UserRelation,
    blocked: false,
    ...initial,
  };
  const when = (relation: UserRelation) =>
    state.relation === relation && !state.blocked;
  on("GET /friends", () => reply(slice(when("FRIEND") ? [friend("u1")] : [])));
  on(REQUESTS, ({ params }) =>
    reply(
      slice(
        when(params.box === "received" ? "RECEIVED" : "REQUESTED")
          ? [request("u1")]
          : [],
      ),
    ),
  );
  on("GET /users/u1", () =>
    state.blocked
      ? fail(404)
      : reply(
          profile({
            relation: state.relation,
            friendRequestId: when("RECEIVED") ? "qu1" : null,
          }),
        ),
  );
  on("GET /users/u1/passport", reply(slice([])));
  on("GET /users/u1/reviews", reply(slice([])));
  on("GET /user/me/blocks", () =>
    reply(slice(state.blocked ? [blocked("u1")] : [])),
  );
  const change = (relation: UserRelation, data?: unknown) => () => {
    state.relation = relation;
    return reply(data);
  };
  on(SEND, change("REQUESTED", { requestId: "qu1", status: "PENDING" }));
  on("POST /friends/requests/qu1/accept", change("FRIEND"));
  on("DELETE /friends/requests/qu1", change("NONE"));
  on("DELETE /friends/u1", change("NONE"));
  on("POST /users/u1/block", () => {
    state.blocked = true;
    return reply();
  });
  on("DELETE /users/u1/block", () => {
    state.blocked = false;
    return reply();
  });
  return state;
}

const counts = (...routes: string[]) =>
  routes.map((route) => callsTo(route).length);

beforeEach(() => {
  serveMainTabs();
  signIn();
});

describe("KAN-139 친구 요청·목록", () => {
  test("응답에 친구 수·코드·새 요청 여부가 없어도 마이 화면이 나온다", async () => {
    const {
      friendCount: _count,
      friendCode: _code,
      hasUnreadFriendRequest: _unread,
      ...old
    } = me({ reviewCount: 3, stampCount: 2 });
    on("GET /user/me", reply(old));
    openApp("/my");
    expect(await screen.findByText("왈왕이")).toBeOnTheScreen();
    expect(button("친구 보기")).toBeOnTheScreen();
    expect(screen.getByText("0")).toBeOnTheScreen();
  });

  test.each([
    ["친구", "GET /friends", "/my/friends", friend],
    ["받은 요청", REQUESTS, "/my/friends?tab=received", request],
    ["차단", "GET /user/me/blocks", "/my/blocks", blocked],
  ])(
    "%s 목록을 마지막 페이지까지 불러온다",
    async (_name, route, url, item) => {
      on(route, ({ params }) =>
        reply(slice([item(`p${params.page}`)], Number(params.page) < 2)),
      );
      openApp(url);
      for (const page of [0, 1, 2]) {
        await screen.findByText(`사용자p${page}`);
        await settle();
        fireEvent(screen.UNSAFE_getByType(FlatList), "endReached");
      }
      await settle();
      expect(callsTo(route).map((call) => call.params.page)).toEqual([0, 1, 2]);
    },
  );

  test("받은 요청을 조회할 때만 내 정보를 다시 불러온다", async () => {
    serveFriends();
    openApp("/my");
    await screen.findByText("왈왕이");
    act(() => router.push("/my/friends"));
    await screen.findByText("아직 친구가 없어요");
    await settle();
    const [before] = counts("GET /user/me");

    fireEvent.press(screen.getByRole("tab", { name: "보낸 요청" }));
    await screen.findByText("보낸 요청이 없어요");
    await settle();
    expect(counts("GET /user/me")).toEqual([before]);

    fireEvent.press(screen.getByRole("tab", { name: "받은 요청" }));
    await screen.findByText("받은 요청이 없어요");
    await waitFor(() => expect(counts("GET /user/me")).toEqual([before + 1]));
  });

  const PROFILE_ROUTES = ["GET /users/u1", "GET /users/u1/passport"];

  test("프로필에서 요청하면 목록, 프로필, 여권이 갱신된다", async () => {
    serveFriends();
    openApp("/my/friends");
    fireEvent.press(await screen.findByRole("tab", { name: "보낸 요청" }));
    await screen.findByText("보낸 요청이 없어요");
    act(() => router.push("/my/friends"));
    await screen.findByText("아직 친구가 없어요");
    act(() => router.push("/user/u1"));
    await screen.findByRole("button", { name: "친구 요청" });
    await settle();
    const [friends, passport] = counts("GET /friends", PROFILE_ROUTES[1]);
    await press("친구 요청");
    expect(
      await screen.findByRole("button", { name: "친구 요청됨" }),
    ).toBeOnTheScreen();
    await waitFor(() =>
      expect(counts("GET /friends", PROFILE_ROUTES[1])).toEqual([
        friends + 1,
        passport + 1,
      ]),
    );
    act(() => router.back());
    act(() => router.back());
    expect(await screen.findByText("사용자u1")).toBeOnTheScreen();
  });

  test.each<[string, UserRelation, string, string, UserRelation]>([
    ["수락", "RECEIVED", "받은 요청", "수락", "FRIEND"],
    ["거절", "RECEIVED", "받은 요청", "거절", "NONE"],
    ["취소", "REQUESTED", "보낸 요청", "취소", "NONE"],
    ["친구 삭제", "FRIEND", "친구", "친구 삭제", "NONE"],
  ])(
    "%s하면 목록, 프로필, 여권이 갱신된다",
    async (name, relation, tab, label, next) => {
      serveFriends({ relation });
      openApp("/user/u1");
      await screen.findByText("초코");
      act(() => router.push("/my/friends"));
      fireEvent.press(await screen.findByRole("tab", { name: tab }));
      await screen.findByText("사용자u1");
      await settle();
      const before = counts(...PROFILE_ROUTES);

      if (name === "친구 삭제") {
        fireEvent.press(screen.getByLabelText("사용자u1님 더보기"));
        await press(label);
        await pressAlertButton("삭제");
      } else {
        await press(label);
      }
      await waitFor(() => expect(screen.queryByText("사용자u1")).toBeNull());
      await waitFor(() =>
        expect(counts(...PROFILE_ROUTES)).toEqual(before.map((n) => n + 1)),
      );
      if (next === "FRIEND") {
        fireEvent.press(screen.getByRole("tab", { name: "친구" }));
        expect(await screen.findByText("사용자u1")).toBeOnTheScreen();
      }
      act(() => router.back());
      expect(
        await screen.findByRole("button", {
          name: next === "FRIEND" ? "친구" : "친구 요청",
        }),
      ).toBeOnTheScreen();
    },
  );

  test("409로 실패해도 안내하고 최신 상태로 바꾼다", async () => {
    const state = serveFriends();
    openApp("/user/u1");
    await screen.findByRole("button", { name: "친구 요청" });
    on(SEND, () => {
      state.relation = "FRIEND";
      return fail(409);
    });
    await press("친구 요청");
    expect(await screen.findByRole("button", { name: "친구" })).toBeDisabled();
    expect(alerts()).toEqual([
      {
        title: "친구 요청 실패",
        message: "이미 친구이거나 처리된 요청이에요.",
      },
    ]);
  });

  test.each([
    ["수락", "POST /friends/requests/qu1/accept"],
    ["거절", "DELETE /friends/requests/qu1"],
  ])("%s을 처리하는 동안 두 버튼을 누를 수 없다", async (label, route) => {
    serveFriends({ relation: "RECEIVED" });
    const pending = deferred();
    on(route, pending.handler);
    openApp("/my/friends?tab=received");
    await screen.findByText("사용자u1");
    const accept = button("수락");
    const reject = button("거절");
    fireEvent.press(label === "수락" ? accept : reject);
    await waitFor(() => expect(accept).toBeDisabled());
    expect(reject).toBeDisabled();
    fireEvent.press(accept);
    fireEvent.press(reject);
    await settle();
    expect(
      counts(
        "POST /friends/requests/qu1/accept",
        "DELETE /friends/requests/qu1",
      ),
    ).toEqual(label === "수락" ? [1, 0] : [0, 1]);
    pending.resolve(reply());
    await settle();
  });

  test("요청됨은 안내만, 친구 아이콘은 눌리지 않는다", async () => {
    const state = serveFriends({ relation: "REQUESTED" });
    openApp("/user/u1");
    await press("친구 요청됨");
    expect(toasts()).toEqual(["친구 요청 수락을 기다리고 있어요."]);
    state.relation = "FRIEND";
    act(() => router.push("/map"));
    act(() => router.back());
    on("GET /users/u2", reply(profile({ userId: "u2", relation: "FRIEND" })));
    on("GET /users/u2/passport", reply(slice([])));
    on("GET /users/u2/reviews", reply(slice([])));
    act(() => router.push("/user/u2"));
    const icon = await screen.findByRole("button", { name: "친구" });
    expect(icon).toBeDisabled();
    fireEvent.press(icon);
    await settle();
    expect(callsTo(SEND)).toHaveLength(0);
  });

  test("받은 요청인데 요청 id가 없으면 요청 API로 바로 친구가 된다", async () => {
    const state = serveFriends({ relation: "RECEIVED" });
    on("GET /users/u1", () =>
      reply(profile({ relation: state.relation, friendRequestId: null })),
    );
    on(SEND, () => {
      state.relation = "FRIEND";
      return reply({ requestId: "qu1", status: "ACCEPTED" });
    });
    openApp("/user/u1");
    await press("친구 요청 수락");
    expect(
      await screen.findByRole("button", { name: "친구" }),
    ).toBeOnTheScreen();
    expect(callsTo(SEND)[0].body).toEqual({ targetUserId: "u1" });
    expect(toasts()).toEqual(["친구가 됐어요!"]);
  });
});

describe("KAN-139 친구 코드", () => {
  const openAdd = async () => {
    openApp("/my/add-friend");
    await screen.findByPlaceholderText(CODE_INPUT);
  };
  const find = async (relation: UserRelation = "NONE") => {
    on(FIND, reply({ ...user("u1"), relation }));
    type(CODE_INPUT, "CODE1");
    await press("찾기");
    await screen.findByText("사용자u1");
  };
  const input = () => screen.getByPlaceholderText(CODE_INPUT);

  test("빈 값이면 찾기가 비활성이고, 찾거나 요청하는 중에는 코드를 못 바꾼다", async () => {
    await openAdd();
    expect(button("찾기")).toBeDisabled();
    type(CODE_INPUT, "   ");
    expect(button("찾기")).toBeDisabled();

    const finding = deferred();
    on(FIND, finding.handler);
    type(CODE_INPUT, "CODE1");
    await press("찾기");
    await waitFor(() => expect(input().props.editable).toBe(false));
    finding.resolve(reply({ ...user("u1"), relation: "NONE" }));
    await screen.findByText("사용자u1");
    await waitFor(() => expect(input().props.editable).toBe(true));

    const sending = deferred();
    on(SEND, sending.handler);
    await press("친구 요청");
    await waitFor(() => expect(input().props.editable).toBe(false));
    sending.resolve(reply({ requestId: "qu1", status: "PENDING" }));
    await waitFor(() => expect(input().props.editable).toBe(true));
  });

  test("코드를 고치면 이전 결과와 에러 안내가 사라진다", async () => {
    await openAdd();
    await find();
    type(CODE_INPUT, "CODE2");
    await waitFor(() => expect(screen.queryByText("사용자u1")).toBeNull());

    on("GET /users/by-friend-code/CODE2", fail(404));
    await press("찾기");
    expect(
      await screen.findByText("사용자를 찾을 수 없어요."),
    ).toBeOnTheScreen();
    type(CODE_INPUT, "CODE3");
    await waitFor(() =>
      expect(screen.queryByText("사용자를 찾을 수 없어요.")).toBeNull(),
    );
  });

  test.each<[UserRelation, string]>([
    ["ME", "내 친구 코드예요"],
    ["FRIEND", "이미 친구예요"],
    ["REQUESTED", "친구 요청을 보냈어요"],
  ])("%s이면 요청 버튼이 없다", async (relation, description) => {
    await openAdd();
    await find(relation);
    expect(screen.getByText(description)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "친구 요청" })).toBeNull();
    expect(screen.queryByRole("button", { name: "수락" })).toBeNull();
  });

  test("프로필에서 요청하고 돌아오면 찾은 사용자의 상태가 바뀐다", async () => {
    serveFriends();
    await openAdd();
    await find();
    await press("사용자u1님 프로필 보기");
    await expectPath("/user/u1");
    await press("친구 요청");
    await screen.findByRole("button", { name: "친구 요청됨" });
    act(() => router.back());
    expect(await screen.findByText("친구 요청을 보냈어요")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "친구 요청" })).toBeNull();
  });

  test("프로필에서 차단하고 돌아오면 결과가 사라진다", async () => {
    serveFriends();
    await openAdd();
    await find();
    await press("사용자u1님 프로필 보기");
    await press("프로필 더보기");
    await press("차단");
    await screen.findByText("차단할까요?");
    await press("차단");
    await expectPath("/my/add-friend");
    await waitFor(() => expect(screen.queryByText("사용자u1")).toBeNull());
  });

  test("복사에 실패하면 안내한다", async () => {
    jest
      .mocked(Clipboard.setStringAsync)
      .mockRejectedValueOnce(new Error("denied"));
    await openAdd();
    await press("내 친구 코드 MYCODE12 복사");
    await waitFor(() => expect(toasts()).toEqual(["복사하지 못했어요."]));
  });
});

describe("KAN-139 차단", () => {
  const block = async () => {
    await press("프로필 더보기");
    await press("차단");
    await screen.findByText("차단할까요?");
    await press("차단");
  };

  test("차단하면 친구·요청·차단 목록과 가게 리뷰가 갱신된다", async () => {
    const state = serveFriends({ relation: "FRIEND" });
    on("GET /stores/s1/reviews", () =>
      reply(
        state.blocked
          ? []
          : [
              storeReview("1", {
                author: user("u1"),
                nickname: "초코",
              }),
            ],
      ),
    );
    openApp("/my/blocks");
    await screen.findByText("차단한 사용자가 없어요");
    act(() => router.push("/my/friends?tab=received"));
    await screen.findByText("받은 요청이 없어요");
    act(() => router.push("/my/friends"));
    await screen.findByText("사용자u1");
    act(() => router.push("/store/s1/reviews"));
    await press("초코 프로필 보기");
    await expectPath("/user/u1");
    await settle();
    const [requests] = counts(REQUESTS);

    await block();
    await expectPath("/store/s1/reviews");
    expect(await screen.findByText("아직 리뷰가 없어요")).toBeOnTheScreen();
    await waitFor(() => expect(counts(REQUESTS)).toEqual([requests + 1]));
    act(() => router.back());
    expect(await screen.findByText("아직 친구가 없어요")).toBeOnTheScreen();
    act(() => router.back());
    act(() => router.back());
    expect(pathname()).toBe("/my/blocks");
    expect(await screen.findByText("사용자u1")).toBeOnTheScreen();
  });

  test("차단에 실패하면 프로필에 남아 안내한다", async () => {
    serveFriends();
    on("POST /users/u1/block", fail(500));
    openApp("/map");
    await screen.findAllByTestId("map-marker");
    act(() => router.push("/user/u1"));
    await block();
    await waitFor(() => expect(alerts()[0]?.title).toBe("차단 실패"));
    expect(pathname()).toBe("/user/u1");
    expect(screen.getByText("초코")).toBeOnTheScreen();
  });

  test("해제 확인창에서 취소하면 차단이 유지된다", async () => {
    on("GET /user/me/blocks", reply(slice([blocked("u1")])));
    openApp("/my/blocks");
    await press("해제");
    await pressAlertButton("취소");
    await settle();
    expect(callsTo("DELETE /users/u1/block")).toHaveLength(0);
    expect(screen.getByText("사용자u1")).toBeOnTheScreen();
  });
});

describe("KAN-139 에러 안내", () => {
  test.each([
    ["404", () => fail(404), "사용자를 찾을 수 없어요."],
    ["409", () => fail(409), "이미 친구이거나 처리된 요청이에요."],
    ["429", () => fail(429), "요청이 너무 많아요. 나중에 다시 시도해주세요."],
    ["네트워크 오류", offline, "네트워크 상태를 확인한 뒤 다시 시도해주세요."],
    [
      "서버 오류",
      () => fail(500),
      "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요.",
    ],
  ])("친구 요청 중 %s를 안내한다", async (_name, failure, message) => {
    serveFriends();
    on(SEND, failure);
    openApp("/user/u1");
    await press("친구 요청");
    await waitFor(() =>
      expect(alerts()).toEqual([{ title: "친구 요청 실패", message }]),
    );
  });

  test("요청 중 로그인이 만료되면 실패 안내를 띄우지 않는다", async () => {
    serveFriends();
    on(SEND, fail(401));
    on("POST /user/reissue", fail(401));
    openApp("/user/u1");
    await press("친구 요청");
    await expectPath("/login");
    await settle();
    expect(alerts()).toEqual([]);
    expect(toasts()).toEqual(["로그인이 만료됐어요. 다시 로그인해주세요."]);
  });

  test.each([
    ["친구", "GET /friends", "/my/friends", friend, "친구 목록을"],
    ["요청", REQUESTS, "/my/friends?tab=received", request, "친구 요청을"],
    ["차단", "GET /user/me/blocks", "/my/blocks", blocked, "차단 목록을"],
  ])(
    "%s 목록 조회에 실패하면 다시 시도할 수 있다",
    async (_name, route, url, item, message) => {
      on(route, fail(500));
      openApp(url);
      expect(
        await screen.findByText(`${message} 불러오지 못했어요`),
      ).toBeOnTheScreen();
      on(route, reply(slice([item("u1")])));
      await press("다시 시도");
      expect(await screen.findByText("사용자u1")).toBeOnTheScreen();
    },
  );
});
