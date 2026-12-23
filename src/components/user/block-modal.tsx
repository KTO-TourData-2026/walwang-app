import { Modal, Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Palette, Radius, Spacing } from "@/constants/theme";

export function BlockModal({
  nickname,
  visible,
  loading,
  onClose,
  onConfirm,
}: {
  nickname: string;
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.title}>
            {[`${nickname}님을`, "차단할까요?"].map((text) => (
              <ThemedText
                key={text}
                type="subtitle02"
                color={Palette.gray[700]}
                style={styles.titleText}
              >
                {text}
              </ThemedText>
            ))}
          </View>
          <ThemedText type="label04" color={Palette.gray[500]}>
            서로의 프로필과 여권을 볼 수 없고, 이 사용자의 리뷰도 보이지 않아요.
            친구 관계와 친구 요청은 삭제돼요.
          </ThemedText>

          <View style={styles.actions}>
            <Button
              label="취소"
              variant="secondary"
              disabled={loading}
              onPress={onClose}
              style={styles.action}
            />
            <Button
              label="차단"
              loading={loading}
              onPress={onConfirm}
              style={[styles.action, styles.confirm]}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: Spacing.four,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  sheet: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radius.large,
    backgroundColor: Palette.background.base,
  },
  title: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: Spacing.one,
  },
  titleText: {
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  action: {
    flex: 1,
    minHeight: 48,
    paddingVertical: Spacing.two,
  },
  confirm: {
    backgroundColor: Palette.error[300],
    borderColor: Palette.error[300],
  },
});
