import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { useReviewDraft } from "@/stores/review-draft";
import { STARTING_POINT_ID } from "@/types/course";

import {
  alerts,
  expectPath,
  openApp,
  press,
  pressInRow,
  settle,
  toasts,
  type,
} from "./helpers/app";
import {
  myReview,
  profile,
  serveMainTabs,
  signIn,
  slice,
  stampDetail,
  storeReview,
} from "./helpers/fixtures";
import { callsTo, fail, offline, on, reply } from "./helpers/server";
import { writtenFiles } from "./helpers/storage";

const keysOf = (route: string) =>
  callsTo(route).map((call) => call.headers["Idempotency-Key"]);

const pressTimes = async (label: string, route: string, count: number) => {
  await press(label);
  await waitFor(() => expect(callsTo(route)).toHaveLength(count));
  await settle();
};

beforeEach(() => {
  serveMainTabs();
  signIn();
});

describe("KAN-162 리뷰 등록", () => {
  const REASON = "거절 사유를 적어주세요";
  const SUBMIT = "리뷰 등록하기";
  const ROUTE = "POST /reviews";

  const openDeniedForm = async () => {
    await press("거절당했어요");
    await expectPath("/review/s1/form");
    fireEvent.press(await screen.findByRole("button", { name: "대형견" }));
    type(REASON, "대형견은 안 된다고 했어요");
  };
  const openFlow = async () => {
    openApp("/store/s1");
    await screen.findByText("멍멍카페");
    await press("리뷰 쓰기");
    await openDeniedForm();
  };

  test("실패한 뒤 같은 내용은 같은 키, 바꾼 내용은 새 키로 보낸다", async () => {
    await openFlow();
    on(ROUTE, offline);
    await pressTimes(SUBMIT, ROUTE, 1);
    await pressTimes(SUBMIT, ROUTE, 2);
    type(REASON, "다른 이유로 거절당했어요");
    await pressTimes(SUBMIT, ROUTE, 3);

    const [first, second, third] = keysOf(ROUTE);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(third).not.toBe(first);
    expect(callsTo(ROUTE)[0].timeout).toBe(30_000);
  });

  test("화면을 나갔다 와서 같은 내용을 보내도 키가 같다", async () => {
    await openFlow();
    on(ROUTE, offline);
    await pressTimes(SUBMIT, ROUTE, 1);
    act(() => router.dismissTo("/store/s1"));
    await press("리뷰 쓰기");
    await openDeniedForm();
    await pressTimes(SUBMIT, ROUTE, 2);

    const [first, second] = keysOf(ROUTE);
    expect(second).toBe(first);
  });

  test("성공한 뒤 같은 내용을 다시 쓰면 새 키로 보낸다", async () => {
    await openFlow();
    on(ROUTE, reply({ reviewId: "r1", stampUrl: null }));
    on("GET /stores/s1/alternatives", reply([]));
    await pressTimes(SUBMIT, ROUTE, 1);
    await expectPath("/review/s1/done");
    await press("닫기");
    act(() => router.push("/store/s1"));
    await press("리뷰 쓰기");
    await openDeniedForm();
    await pressTimes(SUBMIT, ROUTE, 2);

    const [first, second] = keysOf(ROUTE);
    expect(second).not.toBe(first);
  });

  test("리뷰를 삭제하면 실패했던 내용도 새 키로 보낸다", async () => {
    await openFlow();
    on(ROUTE, offline);
    await pressTimes(SUBMIT, ROUTE, 1);

    on("GET /user/me/reviews", reply([myReview("r1")]));
    on("DELETE /reviews/r1", reply());
    act(() => router.push("/my/reviews"));
    await pressInRow("리뷰한 가게 r1 리뷰 더보기");
    await press("삭제");
    await waitFor(() => expect(callsTo("DELETE /reviews/r1")).toHaveLength(1));
    await settle();
    act(() => router.back());
    await pressTimes(SUBMIT, ROUTE, 2);

    const [first, second] = keysOf(ROUTE);
    expect(second).not.toBe(first);
  });

  test.each([
    [409, "오늘은 이미 리뷰를 등록했어요.", "오늘은 이미 리뷰를 등록했어요."],
    [
      429,
      "Too Many Requests",
      "리뷰를 너무 많이 등록했어요. 잠시 후 다시 시도해주세요.",
    ],
  ])("등록 실패 %i을 안내한다", async (status, message, expected) => {
    await openFlow();
    on(ROUTE, fail(status, message));
    await press(SUBMIT);
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(toasts()[0]).toContain(expected);
  });

  test("등록 중 세션이 만료되면 실패 안내 없이 만료 안내만 뜬다", async () => {
    await openFlow();
    on(ROUTE, fail(401));
    on("POST /user/reissue", fail(401));
    await press(SUBMIT);
    await expectPath("/login");
    await settle();
    expect(toasts()).toEqual(["로그인이 만료됐어요. 다시 로그인해주세요."]);
  });
});

describe("KAN-162 영수증 인증", () => {
  const ROUTE = "POST /reviews/receipt-verify";
  const verified = {
    verified: true,
    reason: null,
    matchedName: "멍멍카페",
    similarity: 1,
    receiptToken: "receipt-1",
  };
  const openReceipt = async () => {
    openApp("/review/s1/result");
    await press("들어갔어요");
    await expectPath("/review/s1/receipt");
  };

  test.each([
    [
      "이미 사용한 영수증",
      reply({ ...verified, verified: false, reason: "ALREADY_USED" }),
      "이미 사용한 영수증이에요",
    ],
    [
      "다른 가게 영수증",
      reply({ ...verified, verified: false, reason: "NAME_MISMATCH" }),
      "이 가게가 아닌 것 같아요",
    ],
    ["판독 실패(422)", fail(422), "영수증을 읽지 못했어요"],
  ])("%s을 안내한다", async (_name, response, message) => {
    on(ROUTE, response);
    await openReceipt();
    await press("갤러리에서 선택");
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(callsTo(ROUTE)[0].timeout).toBe(30_000);
  });

  test("요청이 너무 많으면(429) 안내한다", async () => {
    on(ROUTE, fail(429));
    await openReceipt();
    await press("갤러리에서 선택");
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(toasts()[0]).toContain("영수증 인증을 너무 많이 시도했어요.");
  });

  test("등록 때 영수증이 만료되면(403) 내용을 남기고 다시 인증하게 한다", async () => {
    on(ROUTE, reply(verified));
    on("POST /reviews", fail(403));
    await openReceipt();
    await press("갤러리에서 선택");
    await press("반려견 사진 찍기");
    await press("갤러리에서 선택");
    await press("다음");
    await expectPath("/review/s1/form");
    fireEvent.press(await screen.findByRole("button", { name: "소·중형견" }));
    type("사장님이 물그릇을 챙겨주셨어요", "물그릇을 바로 챙겨주셨어요");
    await press("리뷰 등록하기");

    await expectPath("/review/s1/receipt");
    expect(alerts()[0].title).toBe("영수증을 다시 인증해주세요");
    expect(JSON.parse([...writtenFiles.values()].at(-1) ?? "{}")).toMatchObject(
      { receiptToken: "receipt-1", dogAllowed: true },
    );
    expect(useReviewDraft.getState()).toMatchObject({
      content: "물그릇을 바로 챙겨주셨어요",
      receipt: { verified: false, token: null },
    });
    expect(
      await screen.findByRole("button", { name: "갤러리에서 선택" }),
    ).toBeOnTheScreen();
  });
});

describe("KAN-162 코스 저장", () => {
  const ROUTE = "POST /courses";
  const URL =
    "/recommend/result?size=smallMedium&purposes=walk&duration=halfDay&startLat=37.5&startLng=127&startLabel=A" as const;
  const store = (storeId: string, arrivalOrder: number) => ({
    storeId,
    name: `가게 ${storeId}`,
    type: "CAFE",
    lat: 37.5,
    lng: 127,
    address: null,
    arrivalOrder,
    status: null,
    reviewCount: 0,
    tags: [],
  });

  test("다시 열어도 키가 같고, 저장에 성공한 뒤에는 새 키로 보낸다", async () => {
    on(
      "POST /courses/recommend",
      reply({
        id: "c1",
        title: "성수 산책",
        dogSize: "SMALL_MEDIUM",
        purposes: ["WALK"],
        duration: "HALF_DAY",
        totalDistance: 100,
        totalDuration: 5,
        walkPath: null,
        description: null,
        relaxed: false,
        stores: [STARTING_POINT_ID, "a", "b"].map(store),
        legs: [],
        nearby: [],
      }),
    );
    on(ROUTE, offline);
    openApp("/map");
    await screen.findAllByTestId("map-marker");
    act(() => router.push(URL));
    await pressTimes("코스 저장", ROUTE, 1);
    act(() => router.back());
    act(() => router.push(URL));
    on(ROUTE, reply({ courseId: "saved-1" }));
    await pressTimes("코스 저장", ROUTE, 2);
    await screen.findByText("저장 완료");
    act(() => router.back());
    act(() => router.push(URL));
    await pressTimes("코스 저장", ROUTE, 3);

    const [first, second, third] = keysOf(ROUTE);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });
});

describe("KAN-162 댓글·친구 요청", () => {
  test("댓글은 실패 후 같은 내용이면 같은 키, 바꾸면 새 키로 보낸다", async () => {
    const ROUTE = "POST /passports/p1/comments";
    on(
      "GET /users/u1/passport/p1",
      reply(stampDetail({ diary: "즐거운 하루", liked: false })),
    );
    on("GET /passports/p1/comments", reply(slice([])));
    on(ROUTE, offline);
    openApp("/user/u1/stamp/p1");
    await screen.findByPlaceholderText("댓글을 남겨보세요");
    type("댓글을 남겨보세요", "귀여워요");
    await pressTimes("댓글 등록", ROUTE, 1);
    await pressTimes("댓글 등록", ROUTE, 2);
    type("댓글을 남겨보세요", "정말 귀여워요");
    await pressTimes("댓글 등록", ROUTE, 3);

    const [first, second, third] = keysOf(ROUTE);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });

  test("친구 요청은 실패 후 다시 보내도 같은 키를 쓴다", async () => {
    const ROUTE = "POST /friends/requests";
    on("GET /users/u1", reply(profile()));
    on("GET /users/u1/passport", reply(slice([])));
    on("GET /users/u1/reviews", reply(slice([])));
    on(ROUTE, offline);
    openApp("/user/u1");
    await pressTimes("친구 요청", ROUTE, 1);
    await pressTimes("친구 요청", ROUTE, 2);

    const [first, second] = keysOf(ROUTE);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });
});

describe("KAN-162 리뷰 신고", () => {
  test.each([
    [409, "이미 신고한 리뷰예요"],
    [429, "신고를 너무 많이 했어요. 잠시 후 다시 시도해주세요."],
  ])("신고 실패 %i을 안내한다", async (status, message) => {
    on("GET /stores/s1/reviews", reply([storeReview("1")]));
    on("POST /reviews/1/reports", fail(status));
    openApp("/store/s1/reviews");
    await press("리뷰 더보기");
    await press("신고");
    await screen.findByPlaceholderText("신고 사유 (50자 이내)");
    type("신고 사유 (50자 이내)", "광고예요");
    await press("제출");
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(toasts()[0]).toContain(message);
    expect(callsTo("POST /reviews/1/reports")[0].body).toEqual({
      reason: "광고예요",
    });
  });
});
