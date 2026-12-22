import { Modal, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Palette, Radius, Spacing } from "@/constants/theme";

export function CourseSavedModal({
  visible,
  onClose,
  onGoSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onGoSaved: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ThemedText type="subtitle01" color={Palette.gray[700]}>
            저장 완료
          </ThemedText>
          <ThemedText
            type="label03"
            color={Palette.gray[500]}
            style={styles.message}
          >
            코스 저장이 완료되었습니다!{"\n"}저장 탭에서 확인해 보세요
          </ThemedText>

          <View style={styles.actions}>
            <Button
              label="닫기"
              variant="secondary"
              onPress={onClose}
              style={styles.button}
            />
            <Button
              label="저장 탭 바로가기"
              variant="primary"
              onPress={onGoSaved}
              style={styles.button}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  card: {
    width: "100%",
    maxWidth: 340,
    gap: Spacing.three,
    paddingTop: Spacing.four,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    borderRadius: Radius.large,
    backgroundColor: Palette.background.base,
    alignItems: "center",
  },
  message: {
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.two,
    alignSelf: "stretch",
    marginTop: Spacing.two,
  },
  button: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: Spacing.one,
  },
});
