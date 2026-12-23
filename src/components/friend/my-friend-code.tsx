import * as Clipboard from "expo-clipboard";
import { Copy } from "lucide-react-native";
import { Pressable, StyleSheet, ToastAndroid } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useMyProfileQuery } from "@/hooks/user/use-my-profile-query";

export function MyFriendCode() {
  const profileQuery = useMyProfileQuery();
  const code = profileQuery.data?.friendCode;

  if (profileQuery.isLoading) {
    return <LoadingView style={styles.state} />;
  }
  if (!code) {
    return (
      <ErrorState
        message="친구 코드를 불러오지 못했어요"
        onRetry={() => profileQuery.refetch()}
        style={styles.state}
      />
    );
  }

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(code);
    } catch {
      ToastAndroid.show("복사하지 못했어요.", ToastAndroid.SHORT);
      return;
    }
    ToastAndroid.show("친구 코드를 복사했어요.", ToastAndroid.SHORT);
  };

  return (
    <Pressable
      onPress={copy}
      accessibilityRole="button"
      accessibilityLabel={`내 친구 코드 ${code} 복사`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ThemedText
        type="subtitle03"
        color={Palette.gray[700]}
        style={styles.code}
      >
        {code}
      </ThemedText>
      <Copy size={20} color={Palette.main[500]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  state: {
    flex: 0,
    minHeight: 160,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Palette.border.disabled,
  },
  pressed: {
    opacity: 0.7,
  },
  code: {
    flex: 1,
  },
});
