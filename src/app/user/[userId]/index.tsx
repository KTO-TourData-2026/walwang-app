import { useCallback } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { MessageCircleDashed, UserX } from "lucide-react-native";
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hasStatus } from "@/api/http-error";
import { queryKeys } from "@/api/query-keys";
import { MyReviewItem } from "@/components/review/my-review-item";
import { ThemedText } from "@/components/themed-text";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { ScreenHeader } from "@/components/ui/screen-header";
import { PublicPassport } from "@/components/user/public-passport";
import { PublicProfileCard } from "@/components/user/public-profile-card";
import { Palette, Spacing } from "@/constants/theme";
import { usePublicProfileQuery } from "@/hooks/profile/use-public-profile-query";
import { usePublicReviewsQuery } from "@/hooks/profile/use-public-reviews-query";
import type { PublicProfile } from "@/types/profile";

export default function UserProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const profileQuery = usePublicProfileQuery(userId);
  const { refetch } = profileQuery;

  // 위에 쌓인 같은 사용자의 프로필에서 차단하고 돌아온 경우 다시 조회한다.
  useFocusEffect(
    useCallback(() => {
      const profile = queryClient.getQueryState(queryKeys.user.profile(userId));
      if (profile?.isInvalidated) {
        void refetch({ cancelRefetch: false });
      }
    }, [queryClient, userId, refetch]),
  );

  if (profileQuery.isLoading) {
    return (
      <View style={styles.root}>
        <ScreenHeader />
        <LoadingView />
      </View>
    );
  }

  // 차단 여부가 드러나지 않도록 없는 회원과 같은 문구를 쓴다.
  if (hasStatus(profileQuery.error, 404)) {
    return (
      <View style={styles.root}>
        <ScreenHeader />
        <EmptyState
          Icon={UserX}
          title="프로필을 볼 수 없어요"
          actionLabel="뒤로가기"
          onAction={() => router.back()}
          actionStyle={styles.backButton}
        />
      </View>
    );
  }

  if (!profileQuery.data) {
    return (
      <View style={styles.root}>
        <ScreenHeader />
        <ErrorState
          message="프로필을 불러오지 못했어요"
          onRetry={() => profileQuery.refetch()}
        />
      </View>
    );
  }

  return <UserProfileContent profile={profileQuery.data} />;
}

function UserProfileContent({ profile }: { profile: PublicProfile }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reviewsQuery = usePublicReviewsQuery(profile.userId);
  const reviews = reviewsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  const openStore = (storeId: string) =>
    router.push({ pathname: "/store/[placeId]", params: { placeId: storeId } });

  return (
    <View style={styles.root}>
      <ScreenHeader />
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MyReviewItem review={item} onPress={openStore} />
        )}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.four }}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (reviewsQuery.hasNextPage && !reviewsQuery.isFetchingNextPage) {
            reviewsQuery.fetchNextPage();
          }
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <PublicProfileCard profile={profile} />
            <View style={styles.section}>
              <ThemedText type="subtitle02" color={Palette.gray[700]}>
                {profile.nickname}님의 여권
              </ThemedText>
              <PublicPassport
                userId={profile.userId}
                isMe={profile.relation === "ME"}
                canView={profile.canView}
              />
            </View>
            <View style={styles.divider} />
            <ThemedText type="subtitle02" color={Palette.gray[700]}>
              {profile.nickname}님의 리뷰
            </ThemedText>
          </View>
        }
        ListEmptyComponent={
          reviewsQuery.isLoading ? (
            <LoadingView style={styles.reviewState} />
          ) : reviewsQuery.isError ? (
            <ErrorState
              message="리뷰를 불러오지 못했어요"
              onRetry={() => reviewsQuery.refetch()}
              style={styles.reviewState}
            />
          ) : (
            <EmptyState
              Icon={MessageCircleDashed}
              title="아직 남긴 리뷰가 없어요"
              actionLabel={null}
              style={styles.reviewState}
            />
          )
        }
        ListFooterComponent={
          reviewsQuery.isFetchingNextPage ? (
            <ActivityIndicator
              color={Palette.main[500]}
              style={styles.footerLoader}
            />
          ) : null
        }
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  backButton: {
    minHeight: 0,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  header: {
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.one,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border.disabled,
  },
  section: {
    gap: Spacing.three,
  },
  reviewState: {
    minHeight: 200,
  },
  separator: {
    height: 1,
    marginHorizontal: Spacing.four,
    backgroundColor: Palette.border.disabled,
  },
  footerLoader: {
    paddingVertical: Spacing.four,
  },
});
