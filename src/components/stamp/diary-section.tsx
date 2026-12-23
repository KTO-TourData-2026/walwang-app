import { useState } from "react";

import { Alert, Pressable, StyleSheet, ToastAndroid, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useDeleteDiaryMutation } from "@/hooks/user/use-delete-diary-mutation";
import { useSaveDiaryMutation } from "@/hooks/user/use-save-diary-mutation";

const MAX_LENGTH = 200;

export function DiaryText({ diary }: { diary: string }) {
  return (
    <View style={styles.diaryBox}>
      <ThemedText type="label02" color={Palette.gray[700]}>
        {diary}
      </ThemedText>
    </View>
  );
}

export function DiarySection({
  passportId,
  diary,
  editing,
  onEditingChange,
}: {
  passportId: string;
  diary: string | null;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}) {
  const deleteMutation = useDeleteDiaryMutation(passportId);

  if (editing) {
    return (
      <DiaryEditor
        passportId={passportId}
        initial={diary ?? ""}
        onClose={() => onEditingChange(false)}
      />
    );
  }

  if (!diary) {
    return (
      <View style={styles.empty}>
        <ThemedText
          type="label04"
          color={Palette.gray[500]}
          style={styles.emptyText}
        >
          아직 이날의 일기가 없어요
        </ThemedText>
        <Button
          label="일기 쓰기"
          variant="secondary"
          onPress={() => onEditingChange(true)}
        />
      </View>
    );
  }

  const confirmDelete = () =>
    Alert.alert("일기 삭제", "일기를 삭제할까요?", [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: () =>
          deleteMutation.mutate(undefined, {
            onSuccess: () =>
              ToastAndroid.show("일기를 삭제했어요", ToastAndroid.SHORT),
            onError: () =>
              ToastAndroid.show("삭제하지 못했어요", ToastAndroid.SHORT),
          }),
      },
    ]);

  return (
    <View style={styles.container}>
      <DiaryText diary={diary} />
      <View style={styles.links}>
        <TextLink
          label="수정"
          disabled={deleteMutation.isPending}
          onPress={() => onEditingChange(true)}
        />
        <TextLink
          label="삭제"
          disabled={deleteMutation.isPending}
          onPress={confirmDelete}
        />
      </View>
    </View>
  );
}

function DiaryEditor({
  passportId,
  initial,
  onClose,
}: {
  passportId: string;
  initial: string;
  onClose: () => void;
}) {
  const [content, setContent] = useState(initial);
  const saveMutation = useSaveDiaryMutation(passportId);
  const trimmed = content.trim();
  const canSave = trimmed.length > 0 && trimmed !== initial;

  const save = () =>
    saveMutation.mutate(trimmed, {
      onSuccess: () => {
        ToastAndroid.show("일기를 저장했어요", ToastAndroid.SHORT);
        onClose();
      },
      onError: () =>
        ToastAndroid.show(
          "일기를 저장하지 못했어요. 잠시 후 다시 시도해주세요.",
          ToastAndroid.SHORT,
        ),
    });

  return (
    <View style={styles.editor}>
      <TextField
        value={content}
        onChangeText={setContent}
        placeholder="이날 있었던 일을 남겨보세요"
        multiline
        autoFocus
        editable={!saveMutation.isPending}
        maxLength={MAX_LENGTH}
        focusColor={Palette.main[500]}
        accessibilityLabel="일기"
        style={styles.textarea}
      />
      <View style={styles.guide}>
        <ThemedText
          type="label06"
          color={Palette.gray[400]}
          style={styles.guideText}
        >
          여권 공개 범위에 따라 다른 사람에게 보여요
        </ThemedText>
        <ThemedText type="label06" color={Palette.gray[400]}>
          {content.length} / {MAX_LENGTH}
        </ThemedText>
      </View>
      <View style={styles.buttons}>
        <Button
          label="취소"
          variant="secondary"
          disabled={saveMutation.isPending}
          onPress={onClose}
          style={styles.button}
        />
        <Button
          label="저장"
          variant="main"
          loading={saveMutation.isPending}
          disabled={!canSave}
          onPress={save}
          style={styles.button}
        />
      </View>
    </View>
  );
}

function TextLink({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`일기 ${label}`}
    >
      <ThemedText type="label03" color={Palette.gray[500]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  empty: {
    gap: Spacing.three,
  },
  editor: {
    gap: Spacing.two,
  },
  emptyText: {
    paddingHorizontal: Spacing.two,
  },
  diaryBox: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    backgroundColor: Palette.background.subtle,
  },
  links: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.three,
    // 아래 간격(도장 상세 header의 gap 16)을 위와 같은 12로 맞춘다.
    marginBottom: -4,
  },
  textarea: {
    minHeight: 140,
    textAlignVertical: "top",
  },
  guide: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.two,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.two,
  },
  guideText: {
    flexShrink: 1,
  },
  buttons: {
    flexDirection: "row",
    gap: Spacing.two,
  },
  button: {
    flex: 1,
  },
});
