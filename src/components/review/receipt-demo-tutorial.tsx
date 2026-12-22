import { StyleSheet, View } from "react-native";

import { ReceiptStepLayout } from "@/components/review/receipt-step-layout";
import { ThemedText } from "@/components/themed-text";
import { Palette, Radius, Spacing } from "@/constants/theme";

export function ReceiptDemoTutorial({
  placeName,
  onBack,
  onPass,
}: {
  placeName: string;
  onBack: () => void;
  onPass: () => void;
}) {
  return (
    <ReceiptStepLayout
      placeName={placeName}
      backLabel="뒤로"
      onBack={onBack}
      actionLabel="상호명 인식 완료"
      onAction={onPass}
      hint="데모에서는 이 단계를 건너뛰고 통과 처리해요"
    >
      <View style={styles.header}>
        <ThemedText type="head03" color={Palette.gray[700]}>
          영수증 인증 튜토리얼
        </ThemedText>
        <ThemedText type="label04" color={Palette.gray[400]}>
          지금은 데모 모드예요. 가상 상호명이라 실제 영수증과 매칭할 수 없어,
          영수증 인증은 실제로 체험할 수 없어요.
        </ThemedText>
      </View>

      <View style={styles.card}>
        <ThemedText type="subtitle03" color={Palette.gray[700]}>
          실사용에서는 이렇게 동작해요
        </ThemedText>
        <TutorialItem
          title="인증 성공"
          desc="영수증 상호명이 확인되면 바로 반려견 사진 단계로 넘어가요."
        />
        <TutorialItem
          title="판독 실패"
          desc="글씨가 잘 안 보이면 다시 촬영하도록 안내해요."
        />
        <TutorialItem
          title="상호 불일치"
          desc="다른 가게 영수증이면 가게를 다시 선택하도록 안내해요."
        />
      </View>
    </ReceiptStepLayout>
  );
}

function TutorialItem({ title, desc }: { title: string; desc: string }) {
  return (
    <View style={styles.item}>
      <View style={styles.dot} />
      <View style={styles.itemText}>
        <ThemedText type="subtitle04" color={Palette.gray[700]}>
          {title}
        </ThemedText>
        <ThemedText type="label04" color={Palette.gray[400]}>
          {desc}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.two,
  },
  card: {
    gap: Spacing.three,
    marginTop: Spacing.four,
    padding: Spacing.four,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Palette.border.disabled,
    backgroundColor: Palette.white,
  },
  item: {
    flexDirection: "row",
    gap: Spacing.two,
  },
  dot: {
    width: 6,
    height: 6,
    marginTop: 6,
    borderRadius: Radius.pill,
    backgroundColor: Palette.main[400],
  },
  itemText: {
    flex: 1,
    gap: Spacing.half,
  },
});
