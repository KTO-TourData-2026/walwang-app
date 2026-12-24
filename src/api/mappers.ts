import type { Hashtag } from "@/constants/hashtags";
import type { Category, SizeKey } from "@/types/place";
import type { ReviewTag } from "@/types/review";
import type { ServerSize } from "@/types/store";

// 서버 store type(문자열)을 앱 Category로 접는다. swagger에 enum이 없어
// api-architecture.md 규약(PARK/CAFE/… → park/cafe/…)을 따른다.
const TYPE_TO_CATEGORY: Record<string, Category> = {
  PARK: "park",
  CAFE: "cafe",
  RESTAURANT: "restaurant",
  SHOPPING: "shopping",
  // 코스 nearby 전용 타입
  FESTIVAL: "festival",
  ATTRACTION: "attraction",
};

// 이미 경고한 type은 다시 안 찍는다(가게 수백 개면 같은 경고가 도배됨).
const warnedTypes = new Set<string>();

// 서버 store type → 앱 Category. review 도메인(마이 리뷰)에서도 재사용한다.
export function mapCategory(type: string | null | undefined): Category {
  const key = type?.toUpperCase?.() ?? "";
  const category = TYPE_TO_CATEGORY[key];
  if (category) {
    return category;
  }
  if (__DEV__ && !warnedTypes.has(key)) {
    warnedTypes.add(key);
    console.warn(`[store] 알 수 없는 type "${type}" → cafe 폴백`);
  }
  return "cafe";
}

export function toSizeKey(size: ServerSize): SizeKey {
  return size === "SMALL_MEDIUM" ? "smallMedium" : "large";
}

export function toServerSize(size: SizeKey): ServerSize {
  return size === "smallMedium" ? "SMALL_MEDIUM" : "LARGE";
}

// 한글 해시태그(HASHTAGS) → 서버 enum. 리뷰 등록·코스 추천·자연어 검색이 함께 쓴다.
const HASHTAG_TO_REVIEW_TAG: Record<Hashtag, ReviewTag> = {
  넓은마당: "WIDE_YARD",
  펜스완비: "FENCED",
  잔디밭: "LAWN",
  뛰놀기좋아요: "GOOD_FOR_PLAY",
  반려견전용공간: "DOG_ONLY_AREA",
  테라스넓음: "SPACIOUS_TERRACE",
  주차편해요: "EASY_PARKING",
  급수대있음: "WATER_STATION",
  배변봉투제공: "POOP_BAGS",
  강아지방석: "DOG_CUSHION",
  반려견메뉴: "DOG_MENU",
  강아지식기제공: "DOG_BOWL",
  조용해요: "QUIET",
  한적해요: "NOT_CROWDED",
  소심견도편해요: "SHY_DOG_FRIENDLY",
  친구들많아요: "MANY_DOG_FRIENDS",
  첫나들이추천: "GOOD_FIRST_OUTING",
  오래머물기좋아요: "GOOD_FOR_LONG_STAY",
  목줄필요해요: "LEASH_REQUIRED",
};

const REVIEW_TAG_TO_HASHTAG = new Map<string, Hashtag>(
  Object.entries(HASHTAG_TO_REVIEW_TAG).map(([hashtag, tag]) => [
    tag,
    hashtag as Hashtag,
  ]),
);

export function toServerTags(hashtags: readonly string[]): ReviewTag[] {
  return hashtags
    .map((hashtag) => HASHTAG_TO_REVIEW_TAG[hashtag as Hashtag])
    .filter((tag): tag is ReviewTag => Boolean(tag));
}

export function toHashtags(codes: readonly string[]): Hashtag[] {
  return codes
    .map((code) => REVIEW_TAG_TO_HASHTAG.get(code))
    .filter((hashtag): hashtag is Hashtag => Boolean(hashtag));
}
