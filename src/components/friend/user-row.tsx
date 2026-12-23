import type { ReactNode } from "react";

import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Avatar } from "@/components/ui/avatar";
import { Palette, Spacing } from "@/constants/theme";

export function UserRow({
  nickname,
  profileImageUrl,
  description,
  onPress,
  right,
  style,
}: {
  nickname: string;
  profileImageUrl: string | null;
  description?: string;
  onPress?: () => void;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.row, style]}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress ? `${nickname}님 프로필 보기` : undefined}
        style={({ pressed }) => [styles.user, pressed && styles.pressed]}
      >
        <Avatar url={profileImageUrl} size={44} />
        <View style={styles.texts}>
          <ThemedText
            type="subtitle03"
            color={Palette.gray[700]}
            numberOfLines={1}
          >
            {nickname}
          </ThemedText>
          {description ? (
            <ThemedText
              type="label05"
              color={Palette.gray[400]}
              numberOfLines={1}
            >
              {description}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  user: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
  texts: {
    flex: 1,
    gap: Spacing.half,
  },
});
