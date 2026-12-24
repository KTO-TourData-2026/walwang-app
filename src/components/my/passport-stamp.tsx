import { Pencil } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { StampSticker } from "@/components/stamp/stamp-sticker";
import { ThemedText } from "@/components/themed-text";
import { Palette, Radius } from "@/constants/theme";
import type { PassportSummary } from "@/types/user";
import { formatReviewDate } from "@/utils/date";

export function PassportStampView({
  stamp,
  size,
  angle,
  onPress,
  showPencil = false,
}: {
  stamp: PassportSummary;
  size: number;
  angle: number;
  onPress?: (stamp: PassportSummary) => void;
  showPencil?: boolean;
}) {
  const dateLabel = stamp.createdAt ? formatReviewDate(stamp.createdAt) : "";
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => onPress?.(stamp)}
        disabled={!onPress}
        accessibilityRole={onPress ? "button" : "image"}
        accessibilityLabel={showPencil ? "도장, 일기 있음" : "도장"}
        style={({ pressed }) => ({
          transform: [{ rotate: `${angle}deg` }, { scale: pressed ? 0.94 : 1 }],
        })}
      >
        <StampSticker
          stampUrl={stamp.status === "ready" ? stamp.stampUrl : null}
          size={size}
        />
      </Pressable>

      {showPencil ? (
        <View style={styles.pencil} pointerEvents="none">
          <Pencil size={11} color={Palette.white} strokeWidth={2.4} />
        </View>
      ) : null}

      {dateLabel ? (
        // 도장과 같은 기울기로 바로 아래에 생성일자(YYYY.MM.DD)를 표기한다.
        <ThemedText
          type="label06"
          color={Palette.gray[500]}
          style={[
            styles.date,
            { width: size, transform: [{ rotate: `${angle}deg` }] },
          ]}
        >
          {dateLabel}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
  },
  pencil: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
    backgroundColor: Palette.main[400],
  },
  date: {
    marginTop: 0,
    textAlign: "center",
  },
});
