export type PassportCover = {
  label: string;
  top: string;
  bottom: string;
  /** 두 페이지 사이 선. */
  spine: string;
  spineShadow: string;
};

export type PassportPage = {
  label: string;
  outer: string;
  middle: string;
  inner: string;
  border: string;
  innerLine: string;
};

export const PASSPORT_COVERS = {
  navy: {
    label: "남색",
    top: "#37436E",
    bottom: "#222B49",
    spine: "#20294A",
    spineShadow: "#2A3350",
  },
  burgundy: {
    label: "버건디",
    top: "#7A3640",
    bottom: "#4F1F29",
    spine: "#4A1C26",
    spineShadow: "#4F1F29",
  },
  green: {
    label: "초록",
    top: "#3F6650",
    bottom: "#26422F",
    spine: "#233D2E",
    spineShadow: "#26422F",
  },
  brown: {
    label: "갈색",
    top: "#7A5640",
    bottom: "#4E3526",
    spine: "#483023",
    spineShadow: "#4E3526",
  },
  coral: {
    label: "코랄",
    top: "#D9735F",
    bottom: "#A94A39",
    spine: "#963F30",
    spineShadow: "#963F30",
  },
} as const satisfies Record<string, PassportCover>;

export const PASSPORT_PAGES = {
  cream: {
    label: "크림",
    outer: "#FCFAF4",
    middle: "#F1ECE1",
    inner: "#E4DCCE",
    border: "#D8D1C1",
    innerLine: "#C6BEAC",
  },
  white: {
    label: "흰색",
    outer: "#FFFFFF",
    middle: "#F5F5F6",
    inner: "#E6E6E9",
    border: "#D9D9DD",
    innerLine: "#C4C4CA",
  },
  pink: {
    label: "분홍",
    outer: "#FCF8F6",
    middle: "#F4EEEB",
    inner: "#E8DEDA",
    border: "#DAD0CC",
    innerLine: "#C9BDB8",
  },
  sky: {
    label: "하늘",
    outer: "#F9FAFB",
    middle: "#EEF1F3",
    inner: "#DFE4E8",
    border: "#D0D6DB",
    innerLine: "#BCC4CA",
  },
  lime: {
    label: "연두",
    outer: "#FAFBF7",
    middle: "#F0F2EA",
    inner: "#E2E6D9",
    border: "#D4D9CA",
    innerLine: "#C1C7B5",
  },
} as const satisfies Record<string, PassportPage>;

export type PassportCoverId = keyof typeof PASSPORT_COVERS;
export type PassportPageId = keyof typeof PASSPORT_PAGES;

export type PassportColors = {
  cover: PassportCoverId;
  page: PassportPageId;
};

export const DEFAULT_PASSPORT_COLORS: PassportColors = {
  cover: "navy",
  page: "cream",
};
