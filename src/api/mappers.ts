import type { Category, SizeKey } from "@/types/place";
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
