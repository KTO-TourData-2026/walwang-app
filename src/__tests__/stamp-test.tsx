import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { Heart } from "lucide-react-native";
import { FlatList } from "react-native";

import { Palette } from "@/constants/theme";
import type { CommentResponse } from "@/types/passport";

import {
  button,
  dogIcons,
  failImage,
  layoutPassport,
  openApp,
  press,
  pressAlertButton,
  pressInRow,
  settle,
  toasts,
  type,
} from "./helpers/app";
import {
  comment,
  me,
  profile,
  serveMainTabs,
  signIn,
  slice,
  stamp,
  stampDetail,
} from "./helpers/fixtures";
import { callsTo, deferred, fail, offline, on, reply } from "./helpers/server";

const MINE = "GET /user/me/passport/p1";
const THEIRS = "GET /users/u1/passport/p1";
const COMMENTS = "GET /passports/p1/comments";
const CREATE = "POST /passports/p1/comments";
const DIARY = "PUT /user/me/passport/p1/diary";
const COMMENT_INPUT = "댓글을 남겨보세요";
const DIARY_INPUT = "이날 있었던 일을 남겨보세요";
const HIDDEN = "볼 수 없는 도장이에요";

const openMine = async (patch: Record<string, unknown> = {}) => {
  on(MINE, reply(stampDetail(patch)));
  openApp("/my/stamp/p1");
  await screen.findByText("멍멍카페");
};
const openTheirs = async (patch: Record<string, unknown> = {}) => {
  on(
    THEIRS,
    reply(stampDetail({ diary: "즐거운 하루", liked: false, ...patch })),
  );
  openApp("/user/u1/stamp/p1");
  await screen.findByText("멍멍카페");
};
const openCommentMenu = async (index = 0) => {
  const menus = await screen.findAllByLabelText("댓글 더보기");
  fireEvent.press(menus[index]);
};
const writeComment = async (text: string) => {
  await screen.findByPlaceholderText(COMMENT_INPUT);
  type(COMMENT_INPUT, text);
  await press("댓글 등록");
};

beforeEach(() => {
  serveMainTabs();
  signIn();
  on(COMMENTS, reply(slice([])));
});

describe("KAN-138 일기", () => {
  test("비었거나 그대로면 저장할 수 없고 200자까지 쓸 수 있다", async () => {
    await openMine({ diary: "즐거운 하루" });
    fireEvent.press(screen.getByLabelText("일기 수정"));
    const input = await screen.findByPlaceholderText(DIARY_INPUT);
    expect(input.props.maxLength).toBe(200);
    expect(button("저장")).toBeDisabled();
    for (const text of ["", "   ", " 즐거운 하루 "]) {
      type(DIARY_INPUT, text);
      expect(button("저장")).toBeDisabled();
    }
    type(DIARY_INPUT, "더 즐거운 하루");
    expect(button("저장")).toBeEnabled();
  });

  test("저장에 실패하면 쓰던 글이 남고 안내가 나온다", async () => {
    on(DIARY, offline);
    await openMine();
    await press("일기 쓰기");
    type(DIARY_INPUT, "바다에 갔다");
    await press("저장");
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(toasts()[0]).toContain("일기를 저장하지 못했어요.");
    expect(screen.getByDisplayValue("바다에 갔다")).toBeOnTheScreen();
  });

  test("삭제 확인창에서 취소하면 일기가 남는다", async () => {
    await openMine({ diary: "즐거운 하루" });
    fireEvent.press(screen.getByLabelText("일기 삭제"));
    await pressAlertButton("취소");
    await settle();
    expect(callsTo("DELETE /user/me/passport/p1/diary")).toHaveLength(0);
    expect(screen.getByText("즐거운 하루")).toBeOnTheScreen();
  });

  test("저장·삭제하면 상세, 연필 표시, 내 프로필의 여권이 갱신된다", async () => {
    let diary: string | null = null;
    const list = () => [stamp("p1", { hasDiary: diary !== null })];
    on("GET /user/me/passport", () => reply(list()));
    on("GET /users/me", reply(profile({ userId: "me", relation: "ME" })));
    on("GET /users/me/passport", () => reply(slice(list())));
    on("GET /users/me/reviews", reply(slice([])));
    on(MINE, () => reply(stampDetail({ diary })));
    on(DIARY, ({ body }) => {
      diary = (body as { content: string }).content;
      return reply();
    });
    on("DELETE /user/me/passport/p1/diary", () => {
      diary = null;
      return reply();
    });
    const publicCalls = () => callsTo("GET /users/me/passport").length;
    const openStamp = async () => {
      act(() => router.push("/user/me"));
      await waitFor(() => expect(publicCalls()).toBeGreaterThan(0));
      await settle();
      act(() => router.push("/my/stamp/p1"));
      await screen.findByText("멍멍카페");
    };
    const backToMy = () => {
      act(() => router.back());
      act(() => router.back());
    };

    openApp("/my");
    await layoutPassport();
    expect(
      await screen.findByRole("button", { name: "도장" }),
    ).toBeOnTheScreen();

    await openStamp();
    let before = publicCalls();
    await press("일기 쓰기");
    type(DIARY_INPUT, "바다에 갔다");
    await press("저장");
    expect(await screen.findByText("바다에 갔다")).toBeOnTheScreen();
    await waitFor(() => expect(publicCalls()).toBeGreaterThan(before));
    backToMy();
    expect(
      await screen.findByRole("button", { name: "도장, 일기 있음" }),
    ).toBeOnTheScreen();

    await openStamp();
    before = publicCalls();
    fireEvent.press(screen.getByLabelText("일기 삭제"));
    await pressAlertButton("삭제");
    expect(
      await screen.findByText("아직 이날의 일기가 없어요"),
    ).toBeOnTheScreen();
    await waitFor(() => expect(publicCalls()).toBeGreaterThan(before));
    backToMy();
    expect(
      await screen.findByRole("button", { name: "도장" }),
    ).toBeOnTheScreen();
    expect(
      screen.queryByRole("button", { name: "도장, 일기 있음" }),
    ).toBeNull();
  });

  test("없는 도장(404)이면 안내한다", async () => {
    on(MINE, fail(404));
    openApp("/my/stamp/p1");
    expect(
      await screen.findByText("도장 정보를 찾을 수 없어요"),
    ).toBeOnTheScreen();
  });
});

describe("KAN-138 좋아요", () => {
  const LIKE = "POST /passports/p1/likes";
  const heart = () => screen.UNSAFE_getByType(Heart).props;

  test("누르면 바로 바뀌고, 실패하면 돌아가며 안내가 나온다", async () => {
    const like = deferred();
    on(LIKE, like.handler);
    await openTheirs({ likeCount: 3 });
    expect(heart().fill).toBe("none");
    await press("좋아요 3개");
    expect(
      await screen.findByRole("button", { name: "좋아요 4개" }),
    ).toBeSelected();
    expect(heart()).toMatchObject({
      fill: Palette.main[500],
      color: Palette.main[500],
    });

    // 재조회 응답을 막아, 재조회를 기다리지 않고 되돌리고 안내하는지 본다.
    const refetch = deferred();
    on(THEIRS, refetch.handler);
    like.resolve(fail(500));
    expect(
      await screen.findByRole("button", { name: "좋아요 3개" }),
    ).not.toBeSelected();
    expect(heart().fill).toBe("none");
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(toasts()[0]).toContain("좋아요를 반영하지 못했어요.");

    on(LIKE, reply());
    await press("좋아요 3개");
    await waitFor(() => expect(callsTo(LIKE)).toHaveLength(2));
    refetch.resolve(
      reply(stampDetail({ diary: "즐거운 하루", liked: true, likeCount: 4 })),
    );
    await settle();
  });

  test("빠르게 여러 번 눌러도 처리 중에는 한 번만 요청한다", async () => {
    const like = deferred();
    on(LIKE, like.handler);
    on("DELETE /passports/p1/likes", reply());
    await openTheirs({ likeCount: 3 });
    const target = button("좋아요 3개");
    act(() => {
      fireEvent.press(target);
      fireEvent.press(target);
      fireEvent.press(target);
    });
    await settle();
    expect(callsTo(LIKE)).toHaveLength(1);
    expect(callsTo("DELETE /passports/p1/likes")).toHaveLength(0);
    like.resolve(reply());
    await settle();
  });

  test("내 도장에서는 개수만 나오고 눌리지 않는다", async () => {
    await openMine({ diary: "즐거운 하루", likeCount: 3 });
    const count = screen.getByLabelText("좋아요 3개");
    expect(screen.queryByRole("button", { name: "좋아요 3개" })).toBeNull();
    fireEvent.press(count);
    await settle();
    expect(callsTo(LIKE)).toHaveLength(0);
  });
});

describe("KAN-138 댓글", () => {
  test("일기가 없는 도장은 댓글을 조회하지 않고 영역이 없다", async () => {
    await openTheirs({ diary: null });
    await settle();
    expect(callsTo(COMMENTS)).toHaveLength(0);
    expect(screen.queryByLabelText(/^좋아요/)).toBeNull();
    expect(screen.queryByLabelText(/^댓글/)).toBeNull();
    expect(screen.queryByPlaceholderText(COMMENT_INPUT)).toBeNull();
  });

  test("빈 값·공백은 보낼 수 없고, 보내는 중에는 다시 보낼 수 없다", async () => {
    const create = deferred();
    on(CREATE, create.handler);
    await openTheirs();
    const input = await screen.findByPlaceholderText(COMMENT_INPUT);
    expect(button("댓글 등록")).toBeDisabled();
    type(COMMENT_INPUT, "   ");
    expect(button("댓글 등록")).toBeDisabled();
    fireEvent(input, "submitEditing");
    await settle();
    expect(callsTo(CREATE)).toHaveLength(0);

    type(COMMENT_INPUT, "귀여워요");
    const send = button("댓글 등록");
    act(() => {
      fireEvent.press(send);
      fireEvent.press(send);
    });
    await waitFor(() => expect(button("댓글 등록")).toBeDisabled());
    fireEvent(input, "submitEditing");
    await settle();
    expect(callsTo(CREATE)).toHaveLength(1);
    create.resolve(reply());
    await settle();
  });

  test("여러 페이지를 이어서 불러온다", async () => {
    on(COMMENTS, ({ params }) =>
      reply(slice([comment(`${params.page}`)], Number(params.page) < 2)),
    );
    await openTheirs();
    for (const page of [0, 1, 2]) {
      fireEvent(await screen.findByText(`댓글 ${page}`), "endReached");
    }
    await settle();
    expect(callsTo(COMMENTS).map((call) => call.params.page)).toEqual([
      0, 1, 2,
    ]);
  });

  test("댓글을 쓰면 끝 페이지까지 불러와 새 댓글로 내려가고 수가 바뀐다", async () => {
    const scrollToEnd = jest
      .spyOn(FlatList.prototype, "scrollToEnd")
      .mockImplementation(() => {});
    const pages = [[comment("a")], [comment("b")], [comment("c")]];
    on(COMMENTS, ({ params }) => {
      const page = Number(params.page);
      return reply(slice(pages[page], page < pages.length - 1));
    });
    await openTheirs({ commentCount: 3 });
    await screen.findByText("댓글 a");
    on(CREATE, ({ body }) => {
      const { content } = body as { content: string };
      pages[2].push(comment("new", { content, mine: true, deletable: true }));
      on(
        THEIRS,
        reply(
          stampDetail({ diary: "즐거운 하루", liked: false, commentCount: 4 }),
        ),
      );
      return reply();
    });
    await writeComment("귀여워요");
    expect(await screen.findByText("귀여워요")).toBeOnTheScreen();
    expect(await screen.findByLabelText("댓글 4개")).toBeOnTheScreen();
    await settle(200);
    expect(scrollToEnd).toHaveBeenCalled();
    expect(screen.getByPlaceholderText(COMMENT_INPUT).props.value).toBe("");
    scrollToEnd.mockRestore();
  });

  test("작성에 실패하면 입력한 댓글이 남는다", async () => {
    on(CREATE, offline);
    await openTheirs();
    await writeComment("귀여워요");
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(screen.getByDisplayValue("귀여워요")).toBeOnTheScreen();
  });

  test.each<[string, Partial<CommentResponse>, boolean, string[]]>([
    ["내 도장의 다른 사람 댓글", { deletable: true }, true, ["삭제", "신고"]],
    ["내 도장의 내 댓글", { deletable: true, mine: true }, true, ["삭제"]],
    ["다른 도장의 다른 사람 댓글", {}, false, ["신고"]],
    ["다른 도장의 내 댓글", { deletable: true, mine: true }, false, ["삭제"]],
  ])("%s 메뉴", async (_name, patch, mine, expected) => {
    on(COMMENTS, reply(slice([comment("a", patch)])));
    await (mine ? openMine({ diary: "즐거운 하루" }) : openTheirs());
    await openCommentMenu();
    const shown = ["삭제", "신고"].filter((label) =>
      screen.queryByLabelText(label),
    );
    expect(shown).toEqual(expected);
  });

  test("삭제하면 목록과 댓글 수가 바뀐다", async () => {
    let comments = [comment("a", { deletable: true }), comment("b")];
    on(COMMENTS, () => reply(slice(comments)));
    on(MINE, () =>
      reply(
        stampDetail({ diary: "즐거운 하루", commentCount: comments.length }),
      ),
    );
    on("DELETE /comments/a", () => {
      comments = comments.slice(1);
      return reply();
    });
    openApp("/my/stamp/p1");
    expect(await screen.findByLabelText("댓글 2개")).toBeOnTheScreen();
    await openCommentMenu();
    await pressInRow("삭제");
    await pressAlertButton("삭제");
    expect(await screen.findByLabelText("댓글 1개")).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText("댓글 a")).toBeNull());
    expect(screen.getByText("댓글 b")).toBeOnTheScreen();
  });
});

describe("KAN-138 에러 안내", () => {
  const report = async () => {
    await openCommentMenu();
    await press("신고");
    await screen.findByPlaceholderText("신고 사유 (50자 이내)");
    type("신고 사유 (50자 이내)", "광고예요");
    await press("제출");
  };

  test.each([
    [403, HIDDEN],
    [404, HIDDEN],
    [429, "댓글을 너무 많이 남겼어요. 잠시 후 다시 시도해주세요."],
  ])("댓글 작성 실패 %i을 안내한다", async (status, message) => {
    on(CREATE, fail(status));
    await openTheirs();
    await writeComment("귀여워요");
    await waitFor(() => expect(toasts()).toEqual([message]));
  });

  test.each([
    [404, "이미 삭제된 댓글이에요"],
    [409, "이미 신고한 댓글이에요"],
    [429, "신고를 너무 많이 했어요. 잠시 후 다시 시도해주세요."],
  ])("댓글 신고 실패 %i을 안내한다", async (status, message) => {
    on(COMMENTS, reply(slice([comment("a")])));
    on("POST /comments/a/reports", fail(status));
    await openTheirs();
    await report();
    await waitFor(() => expect(toasts()).toEqual([message]));
  });

  test.each([403, 404])(
    "댓글을 쓰는 사이 볼 수 없게 되면(%i) 화면이 바뀐다",
    async (status) => {
      await openTheirs();
      on(CREATE, fail(status));
      on(THEIRS, fail(status));
      await writeComment("귀여워요");
      expect(await screen.findByText(HIDDEN)).toBeOnTheScreen();
      await waitFor(() =>
        expect(screen.queryByPlaceholderText(COMMENT_INPUT)).toBeNull(),
      );
      expect(screen.queryByText("멍멍카페")).toBeNull();
    },
  );

  test("이미 삭제된 댓글을 삭제하면 안내하고 목록에서 뺀다", async () => {
    on(COMMENTS, reply(slice([comment("a", { deletable: true })])));
    await openMine({ diary: "즐거운 하루" });
    await openCommentMenu();
    on("DELETE /comments/a", fail(404));
    on(COMMENTS, reply(slice([])));
    await pressInRow("삭제");
    await pressAlertButton("삭제");
    await waitFor(() => expect(toasts()).toEqual(["이미 삭제된 댓글이에요"]));
    await waitFor(() => expect(screen.queryByText("댓글 a")).toBeNull());
  });

  test("이미 삭제된 댓글을 신고하면 안내하고 목록에서 뺀다", async () => {
    on(COMMENTS, reply(slice([comment("a")])));
    await openTheirs();
    await screen.findByText("댓글 a");
    on("POST /comments/a/reports", () => {
      on(COMMENTS, reply(slice([])));
      return fail(404);
    });
    await report();
    await waitFor(() => expect(toasts()).toEqual(["이미 삭제된 댓글이에요"]));
    await waitFor(() => expect(screen.queryByText("댓글 a")).toBeNull());
  });

  test.each([
    ["내 도장", MINE, "/my/stamp/p1"],
    ["다른 사용자의 도장", THEIRS, "/user/u1/stamp/p1"],
  ])("%s 조회에 실패하면 다시 시도할 수 있다", async (_name, route, url) => {
    on(route, fail(500));
    openApp(url);
    expect(
      await screen.findByText("도장을 불러오지 못했어요"),
    ).toBeOnTheScreen();
    on(route, reply(stampDetail({ liked: false })));
    await press("다시 시도");
    expect(await screen.findByText("멍멍카페")).toBeOnTheScreen();
  });

  test("댓글 조회에 실패하면 다시 시도할 수 있다", async () => {
    on(COMMENTS, fail(500));
    await openTheirs();
    expect(
      await screen.findByText("댓글을 불러오지 못했어요"),
    ).toBeOnTheScreen();
    on(COMMENTS, reply(slice([comment("a")])));
    await press("다시 시도");
    expect(await screen.findByText("댓글 a")).toBeOnTheScreen();
  });
});

describe("KAN-138 사진·도장 이미지", () => {
  const photoUrl = "https://img.test/photo.jpg";
  const stampUrl = "https://img.test/stamp.png";

  test("없으면 강아지 아이콘이 나온다", async () => {
    await openMine();
    expect(screen.getByText("사진이 없어요")).toBeOnTheScreen();
    expect(dogIcons()).toBe(2);
  });

  test("불러오지 못하면 강아지 아이콘이 나온다", async () => {
    await openMine({ photoUrl, stampUrl });
    expect(dogIcons()).toBe(0);
    failImage(photoUrl);
    expect(screen.getByText("사진을 불러오지 못했어요")).toBeOnTheScreen();
    expect(dogIcons()).toBe(1);
    failImage(stampUrl);
    expect(dogIcons()).toBe(2);
  });

  test("여권 도장도 불러오지 못하면 강아지 아이콘이 나온다", async () => {
    on(
      "GET /user/me",
      reply(me({ profileImageUrl: "https://img.test/me.jpg" })),
    );
    on("GET /user/me/passport", reply([stamp("p1", { stampUrl })]));
    openApp("/my");
    await layoutPassport();
    await screen.findByRole("button", { name: "도장" });
    expect(dogIcons()).toBe(0);
    failImage(stampUrl);
    expect(dogIcons()).toBe(1);
  });
});
