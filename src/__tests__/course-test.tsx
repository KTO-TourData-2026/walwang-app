import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { toHashtags, toServerTags } from "@/api/mappers";
import { HASHTAGS } from "@/constants/hashtags";

import {
  button,
  expectPath,
  openApp,
  press,
  settle,
  toasts,
  type,
} from "./helpers/app";
import {
  course,
  serveMainTabs,
  signIn,
  storeCard,
  storeDetail,
} from "./helpers/fixtures";
import { callsTo, deferred, fail, offline, on, reply } from "./helpers/server";
import { writtenFiles } from "./helpers/storage";

const SENTENCE = "예) 조용하고 마당이 넓은 곳이었으면 좋겠어요";
const FIND = "해시태그 찾기";
const RECOMMEND = "맞춤 코스 추천받기";
const PARSE = "POST /search/parse";
const NOT_FOUND = /문장에서 해시태그를 찾지 못했어요/;
const INCLUDE = "이 가게도 코스에 넣기";

const tagReply = (...codes: string[]) =>
  reply({ tags: codes.map((code) => ({ code, name: code })) });

const openKeywords = async () => {
  openApp("/map");
  await screen.findAllByTestId("map-marker");
  act(() => router.push("/recommend/keywords"));
  await screen.findByPlaceholderText(SENTENCE);
};

const pickStart = async (id: string, open: string | RegExp) => {
  await press(open);
  await screen.findByPlaceholderText("장소명으로 검색");
  type("장소명으로 검색", id);
  fireEvent.press(await screen.findByText(`가게 ${id}`));
  await screen.findByRole("button", { name: `출발지 가게 ${id}, 변경` });
};

const fillRequired = async (skip?: string) => {
  if (skip !== "출발지") await pickStart("s1", "출발지 지정");
  if (skip !== "크기") await press("소·중형견");
  if (skip !== "목적") await press("산책");
  if (skip !== "시간") await press("반나절");
};

beforeEach(() => {
  serveMainTabs();
  signIn();
  on("GET /stores/search", ({ params }) =>
    reply([storeCard(String(params.keyword))]),
  );
});

describe("KAN-135 문장으로 해시태그 찾기", () => {
  test("빈 값·공백이면 비활성이고, 찾는 중에는 다시 요청하지 않는다", async () => {
    const parse = deferred();
    on(PARSE, parse.handler);
    await openKeywords();
    expect(button(FIND)).toBeDisabled();
    type(SENTENCE, "   ");
    expect(button(FIND)).toBeDisabled();
    fireEvent(screen.getByPlaceholderText(SENTENCE), "submitEditing");
    expect(callsTo(PARSE)).toHaveLength(0);

    type(SENTENCE, "조용한 곳");
    const find = button(FIND);
    expect(find).toBeEnabled();
    fireEvent.press(find);
    await waitFor(() => expect(find).toBeDisabled());
    fireEvent.press(find);
    fireEvent(screen.getByPlaceholderText(SENTENCE), "submitEditing");
    await settle();
    expect(callsTo(PARSE)).toHaveLength(1);

    parse.resolve(tagReply("QUIET"));
    await waitFor(() => expect(button("#조용해요")).toBeSelected());
  });

  test.each([
    ["422", () => fail(422), NOT_FOUND],
    ["429", () => fail(429), /요청이 많아 지금은 찾을 수 없어요/],
    ["503", () => fail(503), /지금은 문장으로 찾을 수 없어요/],
    ["네트워크 오류", offline, /네트워크 상태를 확인한 뒤 다시 시도해주세요/],
  ])("%s에 맞는 안내가 나온다", async (_name, failure, message) => {
    on(PARSE, failure);
    await openKeywords();
    type(SENTENCE, "조용한 곳");
    await press(FIND);
    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  test("찾은 태그를 더해도 직접 고른 태그가 남고 중복 없이 5개까지다", async () => {
    on(PARSE, tagReply("QUIET", "LAWN", "FENCED", "DOG_MENU", "DOG_BOWL"));
    await openKeywords();
    await press("#목줄필요해요");
    await press("#조용해요");
    type(SENTENCE, "조용하고 잔디밭이 있는 곳");
    await press(FIND);
    await waitFor(() => expect(button("#잔디밭")).toBeSelected());

    const selected = HASHTAGS.filter(
      (tag) => button(`#${tag}`).props.accessibilityState.selected,
    );
    expect([...selected].sort()).toEqual(
      ["목줄필요해요", "조용해요", "잔디밭", "펜스완비", "반려견메뉴"].sort(),
    );
    expect(button("#강아지식기제공")).toBeDisabled();
  });

  test("문장을 고치면 이전 결과와 안내가 사라진다", async () => {
    on(PARSE, tagReply("QUIET"));
    await openKeywords();
    type(SENTENCE, "조용한 곳");
    await press(FIND);
    expect(await screen.findByText(/5개까지만 선택돼요/)).toBeOnTheScreen();
    type(SENTENCE, "조용한 곳이");
    await waitFor(() =>
      expect(screen.queryByText(/5개까지만 선택돼요/)).toBeNull(),
    );

    on(PARSE, fail(422));
    await press(FIND);
    expect(await screen.findByText(NOT_FOUND)).toBeOnTheScreen();
    type(SENTENCE, "다른 문장");
    await waitFor(() => expect(screen.queryByText(NOT_FOUND)).toBeNull());
  });

  test("문장은 결과 화면과 추천 요청에 넘기지 않는다", async () => {
    on(PARSE, tagReply("QUIET"));
    on("POST /courses/recommend", reply(course(["a", "b"])));
    await openKeywords();
    await fillRequired();
    type(SENTENCE, "비밀 문장");
    await press(FIND);
    await waitFor(() => expect(button("#조용해요")).toBeSelected());
    await press(RECOMMEND);
    await screen.findByText("성수 산책");

    const params = (
      screen as unknown as { getSearchParams: () => object }
    ).getSearchParams();
    expect(JSON.stringify(params)).toContain("조용해요");
    expect(JSON.stringify(params)).not.toContain("비밀 문장");
    const [call] = callsTo("POST /courses/recommend");
    expect(call.body).toMatchObject({ tags: ["QUIET"] });
    expect(JSON.stringify(call)).not.toContain("비밀 문장");
  });

  test("해시태그 19개가 서버 코드와 1:1로 바뀌고 모르는 코드는 빠진다", () => {
    const codes = toServerTags(HASHTAGS);
    expect(codes).toEqual([
      "WIDE_YARD",
      "FENCED",
      "LAWN",
      "GOOD_FOR_PLAY",
      "DOG_ONLY_AREA",
      "SPACIOUS_TERRACE",
      "EASY_PARKING",
      "WATER_STATION",
      "POOP_BAGS",
      "DOG_CUSHION",
      "DOG_MENU",
      "DOG_BOWL",
      "QUIET",
      "NOT_CROWDED",
      "SHY_DOG_FRIENDLY",
      "MANY_DOG_FRIENDS",
      "GOOD_FIRST_OUTING",
      "GOOD_FOR_LONG_STAY",
      "LEASH_REQUIRED",
    ]);
    expect(toHashtags(codes)).toEqual(HASHTAGS);
    expect(toHashtags(["QUIET", "NEW_CODE"])).toEqual(["조용해요"]);
  });
});

describe("KAN-135 코스 추천·저장", () => {
  test.each(["출발지", "크기", "목적", "시간"])(
    "%s가 없으면 추천 버튼이 비활성이다",
    async (missing) => {
      await openKeywords();
      await fillRequired(missing);
      expect(button(RECOMMEND)).toBeDisabled();
    },
  );

  test("출발지를 바꾸거나 지우면 코스에 넣기가 해제된다", async () => {
    await openKeywords();
    await fillRequired();
    expect(button(RECOMMEND)).toBeEnabled();
    const include = () => screen.getByRole("checkbox", { name: INCLUDE });
    fireEvent.press(include());
    expect(include()).toBeChecked();
    await pickStart("s2", "출발지 가게 s1, 변경");
    expect(include()).not.toBeChecked();

    fireEvent.press(include());
    expect(include()).toBeChecked();
    fireEvent.press(screen.getByLabelText("출발지 삭제"));
    await screen.findByRole("button", { name: "출발지 지정" });
    expect(screen.queryByRole("checkbox", { name: INCLUDE })).toBeNull();
    await pickStart("s1", "출발지 지정");
    expect(include()).not.toBeChecked();
  });

  test("출발 가게를 넣으면 추천·저장 요청에 startStoreId를 보낸다", async () => {
    on(
      "POST /courses/recommend",
      reply(course(["s1", "b"], { startDistance: 0 })),
    );
    on("POST /courses", reply({ courseId: "saved-1" }));
    await openKeywords();
    await fillRequired();
    fireEvent.press(screen.getByRole("checkbox", { name: INCLUDE }));
    await press(RECOMMEND);
    await press("코스 저장");
    await screen.findByText("저장 완료");

    expect(callsTo("POST /courses/recommend")[0].body).toMatchObject({
      startStoreId: "s1",
    });
    expect(callsTo("POST /courses")[0].body).toMatchObject({
      startStoreId: "s1",
      storeIds: ["s1", "b"],
    });
    expect(screen.queryByText("출발 위치")).toBeNull();
  });

  test("넣지 않으면 출발 위치가 따로 나오고 저장할 가게에는 없다", async () => {
    on("POST /courses/recommend", reply(course(["a", "b"])));
    on("POST /courses", reply({ courseId: "saved-1" }));
    await openKeywords();
    await fillRequired();
    await press(RECOMMEND);
    expect(await screen.findByText("출발 위치")).toBeOnTheScreen();
    expect(screen.getByText(/^2지점/)).toBeOnTheScreen();
    await press("코스 저장");
    await screen.findByText("저장 완료");

    expect(callsTo("POST /courses/recommend")[0].body).not.toHaveProperty(
      "startStoreId",
    );
    const saved = callsTo("POST /courses")[0].body;
    expect(saved).not.toHaveProperty("startStoreId");
    expect(saved).toMatchObject({ storeIds: ["a", "b"] });
  });

  test.each([
    [0, false],
    [120, true],
  ])(
    "저장 코스의 출발 위치와 첫 가게 거리가 %im이면 따로 표시: %s",
    async (startDistance, separate) => {
      on("GET /courses/c1", reply(course(["a", "b"], { startDistance })));
      openApp("/recommend/result?courseId=c1");
      expect(await screen.findByText("가게 a")).toBeOnTheScreen();
      expect(screen.queryAllByText("출발 위치")).toHaveLength(separate ? 1 : 0);
      expect(screen.queryAllByText("카페 · 출발")).toHaveLength(
        separate ? 0 : 1,
      );
    },
  );
});

describe("KAN-135 장소 편집", () => {
  const EDIT = "장소 편집";
  const COMPOSE = "POST /courses/compose";
  const URL =
    "/recommend/result?size=smallMedium&purposes=walk&duration=halfDay&startLat=37.5&startLng=127&startLabel=A";
  const openResult = async (storeIds: string[], suffix = "") => {
    on("POST /courses/recommend", reply(course(storeIds)));
    openApp(URL + suffix);
    await screen.findByText("성수 산책");
  };
  const removal = (id: string) =>
    screen.getByRole("checkbox", { name: `가게 ${id} 빼기` });

  test("가게가 2곳이면 편집할 수 없다", async () => {
    await openResult(["a", "b"]);
    expect(button(EDIT)).toBeDisabled();
  });

  test("2곳이 남을 만큼 고르면 더 고를 수 없다", async () => {
    await openResult(["a", "b", "c", "d"]);
    await press(EDIT);
    fireEvent.press(removal("a"));
    expect(removal("c")).toBeEnabled();
    fireEvent.press(removal("b"));
    expect(removal("c")).toBeDisabled();
    fireEvent.press(removal("c"));
    expect(removal("c")).not.toBeChecked();

    fireEvent.press(removal("b"));
    expect(removal("b")).not.toBeChecked();
    expect(removal("c")).toBeEnabled();
  });

  test("출발 가게는 뺄 수 없다", async () => {
    await openResult(["a", "b", "c"], "&startStoreId=a");
    await press(EDIT);
    expect(screen.queryByRole("checkbox", { name: "가게 a 빼기" })).toBeNull();
    expect(button("1번 지점 가게 a")).toBeDisabled();
    expect(removal("b")).toBeEnabled();
  });

  test("뺀 장소 없이 완료하면 다시 계산하지 않는다", async () => {
    await openResult(["a", "b", "c"]);
    await press(EDIT);
    await press("편집 완료");
    await settle();
    expect(callsTo(COMPOSE)).toHaveLength(0);
    expect(button(EDIT)).toBeEnabled();
  });

  test("다시 계산하지 못하면 코스와 선택이 남고 안내가 나온다", async () => {
    on(COMPOSE, fail(500));
    await openResult(["a", "b", "c"]);
    await press(EDIT);
    fireEvent.press(removal("b"));
    await press("편집 완료");
    await waitFor(() => expect(toasts()).toHaveLength(1));
    expect(toasts()[0]).toContain("경로를 다시 계산하지 못했어요.");
    expect(removal("b")).toBeChecked();
    expect(screen.getByText("가게 b")).toBeOnTheScreen();
    expect(screen.getByText(/^3지점/)).toBeOnTheScreen();
  });

  test("저장한 뒤에는 편집 버튼이 없다", async () => {
    on("POST /courses", reply({ courseId: "saved-1" }));
    await openResult(["a", "b", "c"]);
    expect(button(EDIT)).toBeEnabled();
    await press("코스 저장");
    await screen.findByText("저장 완료");
    expect(screen.queryByText(EDIT)).toBeNull();
  });

  test("저장 코스를 열면 편집 버튼이 없다", async () => {
    on("GET /courses/c1", reply(course(["a", "b", "c"])));
    openApp("/recommend/result?courseId=c1");
    await screen.findByText("가게 a");
    expect(screen.queryByText(EDIT)).toBeNull();
  });
});

describe("KAN-135 동반 정보 출처", () => {
  const openInfo = async () => {
    openApp("/store/s1");
    await press("크기별 상태 근거 보기");
  };

  test.each([
    [null, 0],
    ["한국관광공사", 1],
  ])("출처가 %s이면 출처 줄이 %i개다", async (petInfoSource, count) => {
    on("GET /stores/s1", reply(storeDetail({ petInfoSource })));
    await openInfo();
    await screen.findByText(/확인 리뷰/);
    expect(screen.queryAllByText(/^출처: /)).toHaveLength(count);
  });

  test("검증된 가게의 미확인은 가능, 불가는 불가로 표시한다", async () => {
    const counts = { possibleCount: 0, impossibleCount: 0 };
    on(
      "GET /stores/s1",
      reply(
        storeDetail({
          petVerified: true,
          sizeStatus: [
            { size: "SMALL_MEDIUM", status: "UNKNOWN", ...counts },
            { size: "LARGE", status: "IMPOSSIBLE", ...counts },
          ],
        }),
      ),
    );
    openApp("/store/s1");
    expect(
      await screen.findByText(/소·중형견 가능\s+·\s+대형견 불가/),
    ).toBeOnTheScreen();
  });
});

test("KAN-135 리뷰 등록 때 태그를 서버 코드로 보낸다", async () => {
  on(
    "POST /reviews/receipt-verify",
    reply({
      verified: true,
      reason: null,
      matchedName: "멍멍카페",
      similarity: 1,
      receiptToken: "receipt-1",
    }),
  );
  on("POST /reviews", reply({ reviewId: "r1", stampUrl: null }));
  openApp("/review/s1/result");
  await press("들어갔어요");
  await press("갤러리에서 선택");
  await press("반려견 사진 찍기");
  await press("갤러리에서 선택");
  await press("다음");
  await expectPath("/review/s1/form");
  await press("소·중형견");
  await press("#넓은마당");
  await press("#목줄필요해요");
  type("사장님이 물그릇을 챙겨주셨어요", "물그릇을 바로 챙겨주셨어요");
  await press("리뷰 등록하기");
  await waitFor(() => expect(callsTo("POST /reviews")).toHaveLength(1));
  expect(JSON.parse([...writtenFiles.values()].at(-1) ?? "{}")).toMatchObject({
    tags: ["WIDE_YARD", "LEASH_REQUIRED"],
  });
});
