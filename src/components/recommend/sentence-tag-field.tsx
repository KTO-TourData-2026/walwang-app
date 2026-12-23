import { useState } from "react";

import { Keyboard, StyleSheet, TextInput, View } from "react-native";

import { ApiHttpError, toUserMessage } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import type { Hashtag } from "@/constants/hashtags";
import { Palette, Radius, Spacing, Typography } from "@/constants/theme";
import { useParseSearchMutation } from "@/hooks/search/use-parse-search-mutation";

const MAX_QUERY = 100;

const PRIVACY_NOTICE =
  "이름, 연락처, 건강 상태 같은 개인정보는 입력하지 마세요.";

const NOT_FOUND_MESSAGE =
  "문장에서 해시태그를 찾지 못했어요. 다르게 적거나 아래에서 직접 골라 주세요.";

function errorMessage(error: unknown): string {
  const status = error instanceof ApiHttpError ? error.status : 0;
  switch (status) {
    case 422:
      return NOT_FOUND_MESSAGE;
    case 429:
      return "요청이 많아 지금은 찾을 수 없어요. 잠시 후 다시 시도하거나 아래에서 직접 골라 주세요.";
    case 503:
      return "지금은 문장으로 찾을 수 없어요. 아래에서 해시태그를 직접 골라 주세요.";
    default:
      return `해시태그를 찾지 못했어요. ${toUserMessage(error)}`;
  }
}

/** 문장을 해시태그로 바꿔 주는 입력란(S-10). 찾은 해시태그의 선택은 상위 화면이 맡는다. */
export function SentenceTagField({
  maxTags,
  onFound,
}: {
  maxTags: number;
  onFound: (tags: Hashtag[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const parseMutation = useParseSearchMutation();

  const found = parseMutation.data ?? [];
  const trimmed = query.trim();

  const changeQuery = (next: string) => {
    setQuery(next);
    if (parseMutation.isSuccess || parseMutation.isError) {
      parseMutation.reset();
    }
  };

  const findTags = () => {
    if (trimmed.length === 0 || parseMutation.isPending) {
      return;
    }
    Keyboard.dismiss();
    parseMutation.mutate(trimmed, { onSuccess: onFound });
  };

  const error = parseMutation.isError
    ? errorMessage(parseMutation.error)
    : parseMutation.isSuccess && found.length === 0
      ? NOT_FOUND_MESSAGE
      : undefined;
  const borderColor = error
    ? Palette.error[300]
    : focused
      ? Palette.main[500]
      : Palette.border.default;

  return (
    <FormField
      title="문장으로 해시태그 찾기"
      trailingAlign="end"
      trailing={
        <ThemedText type="label05" color={Palette.gray[400]}>
          {query.length} / {MAX_QUERY}
        </ThemedText>
      }
    >
      <View>
        <View style={[styles.box, { borderColor }]}>
          <TextInput
            value={query}
            onChangeText={changeQuery}
            placeholder="예) 조용하고 마당이 넓은 곳이었으면 좋겠어요"
            placeholderTextColor={Palette.gray[300]}
            maxLength={MAX_QUERY}
            editable={!parseMutation.isPending}
            multiline
            // 여러 줄로 보이되, 엔터는 줄바꿈 대신 찾기로 쓴다.
            submitBehavior="blurAndSubmit"
            returnKeyType="search"
            onSubmitEditing={findTags}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            accessibilityLabel="원하는 장소를 문장으로 입력"
            style={styles.input}
          />
          <Button
            label="해시태그 찾기"
            variant="main"
            size="small"
            loading={parseMutation.isPending}
            disabled={trimmed.length === 0}
            onPress={findTags}
            style={styles.button}
          />
        </View>
        <ThemedText
          type="label06"
          color={error ? Palette.error[300] : Palette.gray[400]}
          style={[styles.message, found.length === 0 && styles.messageReserved]}
        >
          {error ?? PRIVACY_NOTICE}
        </ThemedText>
      </View>

      {found.length > 0 ? (
        <View style={styles.result}>
          <ThemedText type="subtitle05" color={Palette.main[500]}>
            {found.map((tag) => `#${tag}`).join(" ")}
          </ThemedText>
          <ThemedText type="label06" color={Palette.gray[500]}>
            해시태그는 {maxTags}개까지만 선택돼요. 아래에서 확인하고 바꿀 수
            있어요.
          </ThemedText>
        </View>
      ) : null}
    </FormField>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: 12,
    borderWidth: 1,
    borderRadius: Radius.medium,
    backgroundColor: Palette.white,
  },
  input: {
    ...Typography.label04,
    // 100자가 스크롤 없이 보이는 높이(5줄).
    minHeight: Typography.label04.lineHeight * 5,
    padding: 0,
    color: Palette.gray[700],
    includeFontPadding: false,
    textAlignVertical: "top",
  },
  message: {
    marginTop: Spacing.two,
  },
  // 에러가 두 줄로 바뀌어도 아래 내용이 밀리지 않게 두 줄 높이를 잡아 둔다.
  messageReserved: {
    minHeight: Typography.label06.lineHeight * 2,
  },
  result: {
    marginTop: -Spacing.two,
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    backgroundColor: "rgba(255, 154, 134, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 154, 134, 0.40)",
  },
  button: {
    alignSelf: "flex-end",
    minWidth: 94,
    minHeight: 32,
    paddingVertical: Spacing.one,
    paddingHorizontal: 12,
  },
});
