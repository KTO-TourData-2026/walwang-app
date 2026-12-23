import { Modal, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Palette, Radius, Spacing } from "@/constants/theme";

export type ReceiptFailure = "unreadable" | "mismatch" | "used";

const RETAKE_TEXT = {
  unreadable: {
    title: "영수증을 읽지 못했어요",
    description: "글씨가 잘 보이도록 다시 촬영해주세요",
  },
  used: {
    title: "이미 사용한 영수증이에요",
    description: "리뷰에 쓴 영수증은 다시 쓸 수 없어요",
  },
};

export function ReceiptFailureModal({
  failure,
  mismatchName,
  onClose,
  onReselectStore,
}: {
  failure: ReceiptFailure | null;
  mismatchName: string | null;
  onClose: () => void;
  onReselectStore: () => void;
}) {
  const retakeText = RETAKE_TEXT[failure === "used" ? "used" : "unreadable"];

  return (
    <Modal
      visible={failure !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {failure === "mismatch" ? (
            <>
              <ThemedText
                type="subtitle02"
                color={Palette.gray[700]}
                style={styles.text}
              >
                이 가게가 아닌 것 같아요
              </ThemedText>
              <ThemedText
                type="label04"
                color={Palette.gray[400]}
                style={styles.text}
              >
                {mismatchName
                  ? `영수증 상호명: ${mismatchName}`
                  : "영수증 상호명이 선택한 가게와 달라요"}
              </ThemedText>
              <View style={styles.actions}>
                <Button
                  label="가게 다시 선택"
                  variant="secondary"
                  onPress={onReselectStore}
                  style={styles.button}
                />
                <Button
                  label="다시 촬영하기"
                  variant="primary"
                  onPress={onClose}
                  style={styles.button}
                />
              </View>
            </>
          ) : (
            <>
              <ThemedText
                type="subtitle02"
                color={Palette.gray[700]}
                style={styles.text}
              >
                {retakeText.title}
              </ThemedText>
              <ThemedText
                type="label04"
                color={Palette.gray[400]}
                style={styles.text}
              >
                {retakeText.description}
              </ThemedText>
              <View style={styles.actions}>
                <Button
                  label="닫기"
                  variant="secondary"
                  onPress={onClose}
                  style={styles.button}
                />
                <Button
                  label="다시 촬영하기"
                  variant="primary"
                  onPress={onClose}
                  style={styles.button}
                />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.four,
    backgroundColor: "rgba(34, 34, 34, 0.45)",
  },
  card: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radius.large,
    backgroundColor: Palette.white,
  },
  text: {
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  button: {
    flex: 1,
    paddingHorizontal: Spacing.two,
  },
});
