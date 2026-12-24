import { Alert, StyleSheet, ToastAndroid, View } from "react-native";

import { SessionExpiredError, toUserMessage } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Palette, Spacing } from "@/constants/theme";
import { useLinkKakaoMutation } from "@/hooks/user/use-link-kakao-mutation";
import { useUnlinkKakaoMutation } from "@/hooks/user/use-unlink-kakao-mutation";
import { isKakaoCancelled, kakaoErrorMessage } from "@/utils/kakao";

/** 이메일 회원 전용. 카카오로 가입한 회원은 해제할 수 없으므로 렌더하지 않는다. */
export function KakaoLinkSection({ linked }: { linked: boolean }) {
  const linkMutation = useLinkKakaoMutation();
  const unlinkMutation = useUnlinkKakaoMutation();

  const handleLink = async () => {
    try {
      await linkMutation.mutateAsync();
      ToastAndroid.show("카카오 계정을 연동했어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (isKakaoCancelled(error) || error instanceof SessionExpiredError) {
        return;
      }
      Alert.alert("카카오 연동 실패", kakaoErrorMessage(error));
    }
  };

  const unlink = async () => {
    try {
      await unlinkMutation.mutateAsync();
      ToastAndroid.show("카카오 연동을 해제했어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("연동 해제 실패", toUserMessage(error));
    }
  };

  const handleUnlink = () => {
    Alert.alert(
      "카카오 연동 해제",
      "연동을 해제할까요?\n이메일과 비밀번호로는 계속 로그인할 수 있어요.",
      [
        { text: "취소", style: "cancel" },
        { text: "해제", style: "destructive", onPress: unlink },
      ],
    );
  };

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <ThemedText type="subtitle03" color={Palette.gray[700]}>
          카카오 계정 연동
        </ThemedText>
        <ThemedText type="label05" color={Palette.gray[400]}>
          {linked
            ? "카카오로도 로그인할 수 있어요."
            : "연동하면 카카오로도 로그인할 수 있어요."}
        </ThemedText>
      </View>
      <Button
        label={linked ? "해제" : "연동"}
        variant={linked ? "secondary" : "main"}
        size="small"
        onPress={linked ? handleUnlink : handleLink}
        loading={linkMutation.isPending || unlinkMutation.isPending}
        accessibilityLabel={linked ? "카카오 연동 해제" : "카카오 계정 연동"}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  texts: {
    flex: 1,
    gap: Spacing.one,
  },
  button: {
    minHeight: 0,
    minWidth: 58,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: Spacing.two,
  },
});
