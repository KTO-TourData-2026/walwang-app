import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ThemedText } from "@/components/themed-text";
import { Radius, Spacing } from "@/constants/theme";

const KAKAO_YELLOW = "#FEE500";
const KAKAO_SYMBOL = "#191919";
const KAKAO_LABEL = "rgba(0,0,0,0.85)";
const SYMBOL_PATH =
  "M24.0014 14C17.9241 14 13 18.0219 13 22.9825C13 26.1711 15.0368 28.9728 18.1057 30.5656L17.0681 34.5677C17.0295 34.6871 17.0598 34.8151 17.1424 34.9033C17.2029 34.9659 17.2855 35 17.3653 35C17.4341 35 17.5029 34.9772 17.5607 34.9289L22.0196 31.8171C22.661 31.911 23.3215 31.9622 23.9986 31.9622C30.0732 31.9622 35 27.9403 35 22.9797C35 18.0191 30.0759 14 24.0014 14Z";

const DISABLED_OPACITY = 0.7;

type KakaoLoginButtonProps = {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

export function KakaoLoginButton({
  onPress,
  loading = false,
  disabled = false,
}: KakaoLoginButtonProps) {
  const isInactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel="카카오 로그인"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        isInactive && styles.inactive,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={KAKAO_SYMBOL} />
      ) : (
        <View style={styles.content}>
          <Svg width={18} height={17} viewBox="13 14 22 21">
            <Path d={SYMBOL_PATH} fill={KAKAO_SYMBOL} />
          </Svg>
          <ThemedText type="subtitle03" color={KAKAO_LABEL}>
            카카오 로그인
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: KAKAO_YELLOW,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 52,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  inactive: {
    opacity: DISABLED_OPACITY,
  },
});
