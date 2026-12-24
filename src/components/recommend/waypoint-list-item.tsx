import { Footprints, RotateCcw, X } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { CATEGORY_LABEL } from "@/constants/category";
import { Palette, Radius, Spacing } from "@/constants/theme";
import type { CourseWaypoint } from "@/types/course";
import { formatDistance, formatWalkTime } from "@/utils/format";

export function WaypointListItem({
  waypoint,
  stepNumber,
  isLast,
  isStartStore = false,
  removal,
  onPress,
}: {
  waypoint: CourseWaypoint;
  /** 실제 가게 순번(1부터). 출발 위치면 null(번호 없음). */
  stepNumber: number | null;
  isLast: boolean;
  /** 코스에 넣은 출발 가게면 true. "출발"로 표시하고 뺄 수 없다. */
  isStartStore?: boolean;
  /** 장소 빼기 모드일 때만 준다. 행을 누르면 상세 대신 선택이 바뀐다. */
  removal?: {
    selected: boolean;
    disabled: boolean;
    onToggle: (placeId: string) => void;
  };
  onPress: (placeId: string) => void;
}) {
  const leg = waypoint.legToNext;
  const { isStart } = waypoint;
  const canRemove = removal !== undefined && !isStart && !isStartStore;
  const removed = canRemove && removal?.selected === true;
  const inactive =
    isStart || (removal !== undefined && (!canRemove || removal.disabled));

  const press = () => {
    if (removal) {
      removal.onToggle(waypoint.placeId);
      return;
    }
    onPress(waypoint.placeId);
  };

  return (
    <Pressable
      onPress={press}
      disabled={inactive}
      accessibilityRole={isStart ? "text" : canRemove ? "checkbox" : "button"}
      accessibilityState={
        canRemove
          ? { checked: removed, disabled: inactive }
          : { disabled: inactive }
      }
      accessibilityLabel={
        isStart
          ? "출발 위치"
          : canRemove
            ? `${waypoint.name} 빼기`
            : `${stepNumber}번 지점 ${waypoint.name}`
      }
      style={styles.row}
    >
      <View style={styles.timeline}>
        <View style={styles.badge}>
          {isStart ? (
            <View style={styles.startDot} />
          ) : (
            <ThemedText type="subtitle05" color={Palette.white}>
              {stepNumber}
            </ThemedText>
          )}
        </View>
        {!isLast ? <View style={styles.connector} /> : null}
      </View>

      <View style={[styles.content, isLast && styles.contentLast]}>
        <View style={styles.nameRow}>
          <ThemedText
            type="subtitle03"
            color={removed ? Palette.gray[400] : Palette.gray[700]}
            style={[styles.name, removed && styles.removedName]}
          >
            {isStart ? "출발 위치" : waypoint.name}
          </ThemedText>
          {canRemove ? (
            <View style={inactive && styles.iconDisabled}>
              {removed ? (
                <RotateCcw
                  size={16}
                  color={Palette.gray[400]}
                  strokeWidth={2}
                />
              ) : (
                <X size={18} color={Palette.main[500]} strokeWidth={2.5} />
              )}
            </View>
          ) : null}
        </View>
        {isStart ? null : (
          <ThemedText type="label05" color={Palette.gray[400]}>
            {CATEGORY_LABEL[waypoint.category]}
            {isStartStore ? " · 출발" : ""}
          </ThemedText>
        )}

        {leg ? (
          <View style={styles.leg}>
            <Footprints size={13} color={Palette.gray[400]} strokeWidth={2} />
            <ThemedText type="label06" color={Palette.gray[500]}>
              도보 {formatWalkTime(leg.duration)} ·{" "}
              {formatDistance(leg.distance)}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const BADGE_SIZE = 24;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  timeline: {
    alignItems: "center",
    width: BADGE_SIZE,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.main[500],
  },
  startDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.white,
  },
  connector: {
    flex: 1,
    width: 2,
    marginTop: Spacing.one,
    marginBottom: Spacing.one,
    backgroundColor: Palette.border.default,
  },
  content: {
    flex: 1,
    gap: Spacing.half,
    paddingBottom: Spacing.four,
  },
  contentLast: {
    paddingBottom: Spacing.two,
  },
  removedName: {
    textDecorationLine: "line-through",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  name: {
    flexShrink: 1,
  },
  iconDisabled: {
    opacity: 0.3,
  },
  leg: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
});
