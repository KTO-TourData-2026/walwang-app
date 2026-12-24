import { useCallback, useState } from "react";

import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import { Keyboard, ScrollView, StyleSheet, View } from "react-native";

import { hasStatus } from "@/api/http-error";
import { queryKeys } from "@/api/query-keys";
import { FriendCodeResult } from "@/components/friend/friend-code-result";
import { MyFriendCode } from "@/components/friend/my-friend-code";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { ScreenHeader } from "@/components/ui/screen-header";
import { TextField } from "@/components/ui/text-field";
import { Palette, Spacing } from "@/constants/theme";
import { useFindFriendCodeMutation } from "@/hooks/friend/use-find-friend-code-mutation";
import type { FriendCodeUser } from "@/types/friend";
import type { PublicProfile } from "@/types/profile";
import { friendErrorMessage } from "@/utils/friend";

export default function AddFriendScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const findMutation = useFindFriendCodeMutation();
  // 조회·요청 중에 코드를 바꾸면 이전 코드의 결과가 다시 표시되므로 입력을 막는다.
  const busy = useIsMutating() > 0;
  const [code, setCode] = useState("");
  const [user, setUser] = useState<FriendCodeUser | null>(null);
  const trimmedCode = code.trim();

  // 프로필에서 요청·차단하고 돌아오면 결과 카드의 상태를 맞춘다.
  useFocusEffect(
    useCallback(() => {
      setUser((current) => {
        if (!current) {
          return current;
        }
        const profile = queryClient.getQueryState<PublicProfile>(
          queryKeys.user.profile(current.userId),
        );
        if (profile?.isInvalidated) {
          return null;
        }
        return profile?.data
          ? { ...current, relation: profile.data.relation }
          : current;
      });
    }, [queryClient]),
  );

  const changeCode = (next: string) => {
    setCode(next);
    setUser(null);
    findMutation.reset();
  };

  const find = () => {
    if (!trimmedCode || findMutation.isPending) {
      return;
    }
    Keyboard.dismiss();
    setUser(null);
    findMutation.mutate(trimmedCode, { onSuccess: setUser });
  };

  return (
    <View style={styles.root}>
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <ThemedText type="subtitle02" color={Palette.gray[700]}>
            내 친구 코드
          </ThemedText>
          <MyFriendCode />
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle02" color={Palette.gray[700]}>
            친구 코드로 찾기
          </ThemedText>
          <TextField
            value={code}
            onChangeText={changeCode}
            onSubmitEditing={find}
            editable={!busy}
            focusColor={Palette.main[500]}
            placeholder="친구 코드를 입력해주세요"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
            error={
              findMutation.error
                ? friendErrorMessage(findMutation.error)
                : undefined
            }
            rightAccessory={
              <Button
                label="찾기"
                variant="main"
                onPress={find}
                disabled={!trimmedCode || busy}
                loading={findMutation.isPending}
                style={styles.searchButton}
              />
            }
          />
          {user ? (
            <FriendCodeResult
              key={user.userId}
              user={user}
              onPress={() =>
                router.push({
                  pathname: "/user/[userId]",
                  params: { userId: user.userId },
                })
              }
              onRelationChange={(relation) =>
                setUser((current) =>
                  current?.userId === user.userId
                    ? { ...current, relation }
                    : current,
                )
              }
              onConflict={(error) => {
                if (hasStatus(error, 409)) {
                  find();
                }
              }}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  content: {
    gap: Spacing.five,
    padding: Spacing.four,
  },
  section: {
    gap: Spacing.three,
  },
  // 위아래 테두리 2를 더해 내 친구 코드 상자(54)와 높이가 같다.
  searchInput: {
    minHeight: 52,
  },
  searchButton: {
    minHeight: 36,
    minWidth: 64,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: Spacing.two,
  },
});
