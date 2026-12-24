import { Alert, StyleSheet, ToastAndroid, View } from "react-native";

import { SessionExpiredError, toUserMessage } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { SelectChip } from "@/components/ui/select-chip";
import { Palette, Spacing } from "@/constants/theme";
import { useUpdateProfileVisibilityMutation } from "@/hooks/user/use-update-profile-visibility-mutation";
import type { ProfileVisibility } from "@/types/user";

const OPTIONS: { value: ProfileVisibility; label: string }[] = [
  { value: "PUBLIC", label: "전체 공개" },
  { value: "FRIENDS", label: "친구 공개" },
  { value: "PRIVATE", label: "비공개" },
];

export function ProfileVisibilitySection({
  visibility,
}: {
  visibility: ProfileVisibility;
}) {
  const mutation = useUpdateProfileVisibilityMutation();
  const current = mutation.isPending ? mutation.variables : visibility;

  const update = async (next: ProfileVisibility) => {
    try {
      await mutation.mutateAsync(next);
      ToastAndroid.show("공개 범위를 바꿨어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("공개 범위 변경 실패", toUserMessage(error));
    }
  };

  const handleChange = (next: ProfileVisibility) => {
    if (next === current || mutation.isPending) {
      return;
    }
    if (next === "PRIVATE") {
      void update(next);
      return;
    }
    Alert.alert(
      "여권 공개 범위",
      `도장·사진·일기가 ${next === "PUBLIC" ? "다른 사람" : "친구"}에게 보여요.\n바꿀까요?`,
      [
        { text: "취소", style: "cancel" },
        { text: "변경", onPress: () => update(next) },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.texts}>
        <ThemedText type="subtitle03" color={Palette.gray[700]}>
          여권 공개 범위
        </ThemedText>
        <ThemedText type="label05" color={Palette.gray[400]}>
          내 여권의 도장·사진·일기 공개 범위를 정해요.
          {"\n"}프로필 사진·리뷰·도장 수는 항상 공개돼요.
        </ThemedText>
      </View>
      <View style={styles.chips}>
        {OPTIONS.map(({ value, label }) => (
          <SelectChip
            key={value}
            label={label}
            selected={current === value}
            onPress={() => handleChange(value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  texts: {
    gap: Spacing.one,
  },
  chips: {
    flexDirection: "row",
    gap: Spacing.two,
  },
});
