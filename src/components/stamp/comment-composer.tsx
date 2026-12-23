import { useRef, useState } from "react";

import { Send } from "lucide-react-native";
import { Pressable, StyleSheet, ToastAndroid, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hasStatus } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { TextField } from "@/components/ui/text-field";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useCreateCommentMutation } from "@/hooks/passport/use-create-comment-mutation";

const MAX_LENGTH = 50;

function errorMessage(error: unknown): string {
  // 차단 여부가 드러나지 않도록 403·404에 같은 문구를 쓴다.
  if (hasStatus(error, 403) || hasStatus(error, 404)) {
    return "볼 수 없는 도장이에요";
  }
  if (hasStatus(error, 429)) {
    return "댓글을 너무 많이 남겼어요. 잠시 후 다시 시도해주세요.";
  }
  return "댓글을 남기지 못했어요. 잠시 후 다시 시도해주세요.";
}

export function CommentComposer({
  passportId,
  onCreated,
  onUnavailable,
}: {
  passportId: string;
  onCreated: () => void;
  /** 그사이 비공개·삭제·차단된 도장(403·404)이면 부른다. */
  onUnavailable: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [content, setContent] = useState("");
  const createMutation = useCreateCommentMutation(passportId);
  // isPending은 다시 그려진 뒤에야 바뀌어 빠른 연타를 막지 못한다.
  const sendingRef = useRef(false);
  const canSend = content.trim().length > 0 && !createMutation.isPending;

  const send = () => {
    const trimmed = content.trim();
    if (!trimmed || sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    createMutation.mutate(trimmed, {
      onSuccess: () => {
        setContent("");
        onCreated();
      },
      onError: (error) => {
        ToastAndroid.show(errorMessage(error), ToastAndroid.SHORT);
        if (hasStatus(error, 403) || hasStatus(error, 404)) {
          onUnavailable();
        }
      },
      onSettled: () => {
        sendingRef.current = false;
      },
    });
  };

  return (
    <View
      style={[styles.container, { paddingBottom: insets.bottom + Spacing.two }]}
    >
      <TextField
        value={content}
        onChangeText={setContent}
        placeholder="댓글을 남겨보세요"
        maxLength={MAX_LENGTH}
        editable={!createMutation.isPending}
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={send}
        focusColor={Palette.main[500]}
        accessibilityLabel="댓글"
        containerStyle={styles.field}
        rightAccessory={
          <ThemedText type="label06" color={Palette.gray[400]}>
            {content.length}/{MAX_LENGTH}
          </ThemedText>
        }
      />
      <Pressable
        onPress={send}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="댓글 등록"
        accessibilityState={{ disabled: !canSend }}
        style={[styles.sendButton, !canSend && styles.sendDisabled]}
      >
        <Send size={18} color={Palette.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Palette.border.disabled,
    backgroundColor: Palette.background.base,
  },
  field: {
    flex: 1,
  },
  sendButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
    backgroundColor: Palette.main[400],
  },
  sendDisabled: {
    backgroundColor: Palette.gray[200],
  },
});
