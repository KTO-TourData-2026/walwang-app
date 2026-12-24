import { Alert, StyleSheet, ToastAndroid, View } from "react-native";

import { ApiHttpError, SessionExpiredError } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Palette, Spacing } from "@/constants/theme";
import { useDeleteKakaoEmailMutation } from "@/hooks/user/use-delete-kakao-email-mutation";

/** 카카오로 가입한 회원 전용. 처리방침 12조의 카카오 이메일 조회·삭제를 제공한다. */
export function KakaoEmailSection({ email }: { email: string | null }) {
  const deleteMutation = useDeleteKakaoEmailMutation();

  const deleteEmail = async () => {
    try {
      await deleteMutation.mutateAsync();
      ToastAndroid.show("이메일을 삭제했어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      // ApiHttpError면 동의 철회는 끝났고 서버 반영만 실패한 상태다.
      Alert.alert(
        "이메일 삭제 실패",
        error instanceof ApiHttpError
          ? "이메일 제공 동의는 철회됐지만 저장된 이메일을 지우지 못했어요. 다음에 카카오로 로그인하면 삭제돼요."
          : "카카오 인증 중 문제가 생겼어요. 로그아웃한 뒤 카카오로 다시 로그인하고 시도해주세요.",
      );
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "카카오 이메일 삭제",
      "이메일 제공 동의를 철회하고 저장된 이메일을 삭제할까요?\n삭제해도 서비스는 그대로 이용할 수 있어요.",
      [
        { text: "취소", style: "cancel" },
        { text: "삭제", style: "destructive", onPress: deleteEmail },
      ],
    );
  };

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <ThemedText type="subtitle03" color={Palette.gray[700]}>
          카카오 계정 이메일
        </ThemedText>
        <ThemedText type="label05" color={Palette.gray[400]}>
          {email ?? "미제공"}
        </ThemedText>
        {email ? null : (
          <ThemedText type="label06" color={Palette.gray[400]}>
            {
              "이메일은 카카오로 가입할 때 동의 화면에서만 제공할 수 있어요.\n제공하지 않아도 서비스 이용에는 제한이 없어요."
            }
          </ThemedText>
        )}
      </View>
      {email ? (
        <Button
          label="삭제"
          variant="secondary"
          size="small"
          onPress={handleDelete}
          loading={deleteMutation.isPending}
          accessibilityLabel="카카오 계정 이메일 삭제"
          style={styles.button}
        />
      ) : null}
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
