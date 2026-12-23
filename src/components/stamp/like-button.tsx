import { useRef } from "react";

import { Heart } from "lucide-react-native";
import { Pressable, StyleSheet, ToastAndroid, View } from "react-native";

import { hasStatus } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { Palette, Spacing } from "@/constants/theme";
import { useToggleLikeMutation } from "@/hooks/passport/use-toggle-like-mutation";

/** 내 도장용. 서버가 내 도장에는 liked를 주지 않아 개수만 보여준다. */
export function LikeCount({ count }: { count: number }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`좋아요 ${count}개`}
    >
      <Heart size={20} color={Palette.gray[400]} />
      <ThemedText type="label03" color={Palette.gray[500]}>
        {count}
      </ThemedText>
    </View>
  );
}

export function LikeButton({
  userId,
  passportId,
  liked,
  count,
}: {
  userId: string;
  passportId: string;
  liked: boolean;
  count: number;
}) {
  const likeMutation = useToggleLikeMutation(userId, passportId);
  // isPending은 다시 그려진 뒤에야 바뀌어 빠른 연타를 막지 못한다.
  const pendingRef = useRef(false);

  const toggle = () => {
    if (pendingRef.current) {
      return;
    }
    pendingRef.current = true;
    likeMutation.mutate(!liked, {
      onError: (error) =>
        ToastAndroid.show(
          hasStatus(error, 403) || hasStatus(error, 404)
            ? "볼 수 없는 도장이에요"
            : "좋아요를 반영하지 못했어요",
          ToastAndroid.SHORT,
        ),
      onSettled: () => {
        pendingRef.current = false;
      },
    });
  };

  return (
    <Pressable
      style={styles.row}
      onPress={toggle}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`좋아요 ${count}개`}
      accessibilityState={{ selected: liked }}
    >
      <Heart
        size={20}
        color={liked ? Palette.main[500] : Palette.gray[400]}
        fill={liked ? Palette.main[500] : "none"}
      />
      <ThemedText
        type="label03"
        color={liked ? Palette.main[500] : Palette.gray[500]}
      >
        {count}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
});
