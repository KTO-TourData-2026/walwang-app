import { useState } from "react";

import { HelpCircle } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { SIZE_LABEL, STATUS_LABEL } from "@/constants/status";
import { Palette, Radius, Spacing } from "@/constants/theme";
import type { PlaceStatus, SizeKey } from "@/types/place";

export function SizeStatusSection({
  sizeStatus,
  counts,
  verified,
  source,
  isNearby = false,
}: {
  sizeStatus: Record<SizeKey, PlaceStatus>;
  /** 크기별 "동반 확인(가능)" 리뷰 수. 상세 응답 sizeCounts.possible에서 온다. */
  counts: Record<SizeKey, number>;
  verified: boolean;
  source: string | null;
  /** 코스의 주변 장소. 리뷰를 받을 수 없어 리뷰 수 대신 전용 안내를 보여준다. */
  isNearby?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const statusColor = (status: PlaceStatus) => Palette.status[status][300];

  const hasDenied =
    sizeStatus.smallMedium === "denied" || sizeStatus.large === "denied";

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <ThemedText
          type="label03"
          color={Palette.gray[700]}
          style={styles.line}
        >
          {SIZE_LABEL.smallMedium}{" "}
          <ThemedText
            type="label03"
            color={statusColor(sizeStatus.smallMedium)}
          >
            {STATUS_LABEL[sizeStatus.smallMedium]}
          </ThemedText>
          <ThemedText type="label03" color={Palette.gray[300]}>
            {"   ·   "}
          </ThemedText>
          {SIZE_LABEL.large}{" "}
          <ThemedText type="label03" color={statusColor(sizeStatus.large)}>
            {STATUS_LABEL[sizeStatus.large]}
          </ThemedText>
        </ThemedText>

        <Pressable
          onPress={() => setOpen((prev) => !prev)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="크기별 상태 근거 보기"
        >
          <HelpCircle size={16} color={Palette.gray[400]} />
        </Pressable>
      </View>

      {open ? (
        <View style={styles.popover}>
          {isNearby ? null : (
            <ThemedText type="label03" color={Palette.gray[700]}>
              소·중형견 확인 리뷰{" "}
              <ThemedText type="subtitle04" color={Palette.main[500]}>
                {counts.smallMedium}
              </ThemedText>
              건
              <ThemedText type="label03" color={Palette.gray[300]}>
                {"   ·   "}
              </ThemedText>
              대형견 확인 리뷰{" "}
              <ThemedText type="subtitle04" color={Palette.main[500]}>
                {counts.large}
              </ThemedText>
              건
            </ThemedText>
          )}

          <View style={styles.notice}>
            <ThemedText type="label06" color={Palette.gray[500]}>
              {isNearby
                ? "공식 출처에서 반려견 동반 장소로 안내한 곳이에요."
                : verified
                  ? hasDenied
                    ? "공식 출처로 검증된 장소지만, 리뷰로 불가가 확정된 크기가 있어요."
                    : "공식 출처로 검증된 장소는 리뷰 수가 적어도 가능으로 보여져요."
                  : "일정 리뷰 수를 충족시키면 상태가 확정돼요."}
            </ThemedText>
            {source ? (
              <ThemedText type="label06" color={Palette.gray[500]}>
                출처: {source}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  line: {
    flexShrink: 1,
  },
  // 출처가 중간에서 끊기지 않고 통째로 다음 줄로 넘어가게 한다.
  notice: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: Spacing.one,
  },
  popover: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    backgroundColor: "rgba(255, 154, 134, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 154, 134, 0.40)",
  },
});
