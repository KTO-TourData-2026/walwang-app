import { act, screen, waitFor } from "@testing-library/react-native";

import { openApp, type } from "./helpers/app";
import { serveMainTabs, signIn, storeCard } from "./helpers/fixtures";
import { callsTo, deferred, fail, on, reply } from "./helpers/server";

const SAVED = "GET /user/store";
const PAGE_SIZE = 20;

const savedPage = (prefix: string) =>
  Array.from({ length: PAGE_SIZE }, (_, i) => storeCard(`${prefix}-${i}`));

beforeEach(() => {
  serveMainTabs();
  signIn();
});

describe("저장한 장소", () => {
  test("마지막 페이지에 있는 가게도 상세에서 저장됨으로 보인다", async () => {
    const pages = [savedPage("a"), savedPage("b"), [storeCard("s1")]];
    on(SAVED, ({ params }) => reply(pages[Number(params.page)]));
    openApp("/store/s1");
    expect(await screen.findByLabelText("저장 해제")).toBeOnTheScreen();
    expect(callsTo(SAVED).map((call) => call.params)).toEqual([
      expect.objectContaining({ page: 0, size: PAGE_SIZE }),
      expect.objectContaining({ page: 1, size: PAGE_SIZE }),
      expect.objectContaining({ page: 2, size: PAGE_SIZE }),
    ]);
  });

  test("서버가 같은 페이지를 반복해도 조회를 끝내고 목록을 보여준다", async () => {
    // 멈추지 않으면 끝없이 조회하므로 5페이지부터는 실패시킨다.
    on(SAVED, ({ params }) =>
      Number(params.page) < 5 ? reply(savedPage("a")) : fail(400),
    );
    openApp("/saved");
    expect(await screen.findByText("가게 a-0")).toBeOnTheScreen();
    expect(callsTo(SAVED)).toHaveLength(2);
  });
});

test("지도를 옮기고 축소하면 그 위치를 최대 반경 5km로 다시 조회한다", async () => {
  on("GET /stores", ({ params }) =>
    reply(
      params.lat === 35.158
        ? [storeCard("b1"), storeCard("b2"), storeCard("b3")]
        : [storeCard("s1")],
    ),
  );
  openApp("/map");
  expect(await screen.findAllByTestId("map-marker")).toHaveLength(1);

  act(() =>
    screen.getByTestId("naver-map").props.onCameraIdle({
      latitude: 35.1581,
      longitude: 129.1604,
      region: {
        latitude: 34.6581,
        longitude: 128.6604,
        latitudeDelta: 1,
        longitudeDelta: 1,
      },
    }),
  );
  await waitFor(() =>
    expect(screen.getAllByTestId("map-marker")).toHaveLength(3),
  );
  expect(callsTo("GET /stores").at(-1)?.params).toMatchObject({
    lat: 35.158,
    lng: 129.16,
    radius: 5000,
    limit: 300,
  });
});

test("검색어를 바꾸면 새 결과가 올 때까지 이전 결과를 보여주지 않는다", async () => {
  const next = deferred();
  on("GET /stores/search", (call) =>
    call.params.keyword === "멍" ? reply([storeCard("old")]) : next.handler(),
  );
  openApp("/map");
  await screen.findByPlaceholderText("가게명으로 검색");
  type("가게명으로 검색", "멍");
  expect(await screen.findByText("가게 old")).toBeOnTheScreen();

  type("가게명으로 검색", "멍멍");
  expect(screen.queryByText("가게 old")).toBeNull();
  await waitFor(() => expect(callsTo("GET /stores/search")).toHaveLength(2));
  expect(screen.queryByText("가게 old")).toBeNull();
  expect(screen.getByText("검색 중…")).toBeOnTheScreen();

  next.resolve(reply([storeCard("new")]));
  expect(await screen.findByText("가게 new")).toBeOnTheScreen();
});
