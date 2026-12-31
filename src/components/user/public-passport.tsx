import { useEffect } from "react";

import { useRouter } from "expo-router";
import { Lock } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { hasStatus } from "@/api/http-error";
import { Passport } from "@/components/my/passport";
import { ThemedText } from "@/components/themed-text";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { usePublicPassportQuery } from "@/hooks/profile/use-public-passport-query";
import type { PassportSummary } from "@/types/user";

export function PublicPassport({
  userId,
  isMe,
  canView,
}: {
  userId: string;
  isMe: boolean;
  canView: boolean;
}) {
  return canView ? (
    <PassportContent userId={userId} isMe={isMe} />
  ) : (
    <PrivateNotice />
  );
}

function PassportContent({ userId, isMe }: { userId: string; isMe: boolean }) {
  const router = useRouter();
  const {
    data,
    error,
    isLoading,
    isError,
    hasNextPage,
    isFetching,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
  } = usePublicPassportQuery(userId);

  // 여권은 모든 도장을 한 번에 그리므로 끝 페이지까지 이어받는다.
  // 재조회 중에 fetchNextPage를 부르면 재조회가 취소되므로 isFetching으로 막는다.
  useEffect(() => {
    if (hasNextPage && !isFetching && !isFetchNextPageError) {
      void fetchNextPage();
    }
  }, [data, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  if (isLoading) {
    return <LoadingView style={styles.state} />;
  }
  // 프로필을 연 뒤 상대가 공개 범위를 바꾸면 canView가 true여도 403이 온다.
  if (hasStatus(error, 403)) {
    return <PrivateNotice />;
  }
  if (isError) {
    return (
      <ErrorState
        message="여권을 불러오지 못했어요"
        onRetry={() => refetch()}
        style={styles.state}
      />
    );
  }

  const openStamp = (stamp: PassportSummary) =>
    isMe
      ? router.push({
          pathname: "/my/stamp/[stampId]",
          params: { stampId: stamp.id },
        })
      : router.push({
          pathname: "/user/[userId]/stamp/[stampId]",
          params: { userId, stampId: stamp.id },
        });

  return (
    <Passport
      stamps={data?.pages.flatMap((page) => page.items) ?? []}
      onSelectStamp={openStamp}
    />
  );
}

function PrivateNotice() {
  return (
    <View style={[styles.state, styles.notice]}>
      <Lock size={28} color={Palette.gray[300]} />
      <ThemedText type="label04" color={Palette.gray[400]}>
        공개되지 않은 여권이에요
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  state: {
    minHeight: 200,
  },
  notice: {
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Palette.border.disabled,
    backgroundColor: Palette.background.subtle,
  },
});
