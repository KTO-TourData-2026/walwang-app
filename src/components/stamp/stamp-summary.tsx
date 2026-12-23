import { useState } from "react";

import { Image } from "expo-image";
import { Dog, MapPin } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Palette, Radius, Spacing } from "@/constants/theme";
import type { PassportStamp } from "@/types/user";
import { formatDateWithWeekday } from "@/utils/date";
import { hasCustomStamp, isLoadableImageUrl } from "@/utils/stamp";

const STAMP_SIZE = 96;
const PIN_SIZE = 18;

export function StampSummary({
  stamp,
  onPressStore,
}: {
  stamp: PassportStamp;
  onPressStore: () => void;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [stampFailed, setStampFailed] = useState(false);
  const showStamp =
    stamp.status === "ready" && hasCustomStamp(stamp.stampUrl) && !stampFailed;

  return (
    <View style={styles.container}>
      <View>
        <View style={styles.photoWrap}>
          {isLoadableImageUrl(stamp.photoUrl) && !photoFailed ? (
            <Image
              source={{ uri: stamp.photoUrl }}
              style={styles.image}
              contentFit="cover"
              transition={150}
              accessibilityLabel="방문 때 찍은 반려견 사진"
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <View style={styles.photoFallback}>
              <Dog size={72} color={Palette.gray[300]} strokeWidth={1.6} />
              <ThemedText type="label05" color={Palette.gray[400]}>
                {photoFailed ? "사진을 불러오지 못했어요" : "사진이 없어요"}
              </ThemedText>
            </View>
          )}
        </View>

        <View style={[styles.stamp, showStamp ? null : styles.stampFallback]}>
          {showStamp ? (
            <Image
              source={{ uri: stamp.stampUrl as string }}
              style={styles.image}
              contentFit="contain"
              cachePolicy="memory-disk"
              transition={120}
              accessibilityLabel="도장"
              onError={() => setStampFailed(true)}
            />
          ) : (
            <Dog
              size={STAMP_SIZE * 0.46}
              color={Palette.main[400]}
              strokeWidth={1.8}
            />
          )}
        </View>
      </View>

      <View style={styles.info}>
        <Pressable
          style={styles.storeRow}
          onPress={onPressStore}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${stamp.storeName} 상세 보기`}
        >
          <MapPin size={PIN_SIZE} color={Palette.main[500]} />
          <ThemedText
            type="subtitle02"
            color={Palette.gray[700]}
            style={styles.storeName}
          >
            {stamp.storeName}
          </ThemedText>
        </Pressable>
        <ThemedText
          type="label04"
          color={Palette.gray[400]}
          style={styles.date}
        >
          {formatDateWithWeekday(stamp.createdAt)}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  photoWrap: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: Radius.large,
    backgroundColor: Palette.background.subtle,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  photoFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
  },
  stamp: {
    position: "absolute",
    right: Spacing.three,
    bottom: Spacing.three,
    width: STAMP_SIZE,
    height: STAMP_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  stampFallback: {
    borderRadius: Radius.pill,
    backgroundColor: Palette.background.base,
  },
  info: {
    gap: Spacing.one,
  },
  // 가게명 글자와 왼쪽 끝을 맞춘다.
  date: {
    paddingLeft: Spacing.two + PIN_SIZE + Spacing.one,
  },
  storeRow: {
    paddingHorizontal: Spacing.two,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  storeName: {
    flexShrink: 1,
  },
});
