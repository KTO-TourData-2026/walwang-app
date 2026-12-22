import { Check } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { ReceiptStepLayout } from "@/components/review/receipt-step-layout";
import { ThemedText } from "@/components/themed-text";
import { Palette, Radius, Spacing } from "@/constants/theme";

export function ReceiptVerified({
  placeName,
  backLabel,
  onBack,
  onNext,
}: {
  placeName: string;
  backLabel: string;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <ReceiptStepLayout
      placeName={placeName}
      backLabel={backLabel}
      onBack={onBack}
      actionLabel="반려견 사진 찍기"
      onAction={onNext}
      hint="사진은 스탬프 재료로 쓰여요"
    >
      <View style={styles.verifiedBlock}>
        <View style={styles.checkCircle}>
          <Check
            size={36}
            color={Palette.status.allowed[300]}
            strokeWidth={3}
          />
        </View>

        <View style={styles.titleGroup}>
          <ThemedText
            type="head03"
            color={Palette.gray[700]}
            style={styles.center}
          >
            영수증 인증이 완료됐어요
          </ThemedText>
          <ThemedText
            type="label04"
            color={Palette.gray[400]}
            style={styles.center}
          >
            {placeName} · 상호명 확인 완료
          </ThemedText>
        </View>
      </View>
    </ReceiptStepLayout>
  );
}

const styles = StyleSheet.create({
  verifiedBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.four,
  },
  titleGroup: {
    gap: Spacing.two,
  },
  center: {
    textAlign: "center",
  },
  checkCircle: {
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
    backgroundColor: Palette.status.allowed[100],
  },
});
