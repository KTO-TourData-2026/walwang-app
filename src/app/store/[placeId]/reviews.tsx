import { useState } from "react";

import { useLocalSearchParams, useRouter } from "expo-router";
import { Flag, Trash2 } from "lucide-react-native";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ReportModal } from "@/components/review/report-modal";
import { ReviewCard } from "@/components/review/review-card";
import { ThemedText } from "@/components/themed-text";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { PopoverMenu, type MenuAnchor } from "@/components/ui/popover-menu";
import { ScreenHeader } from "@/components/ui/screen-header";
import { Palette, Spacing } from "@/constants/theme";
import { useDeleteReviewMutation } from "@/hooks/review/use-delete-review-mutation";
import { useReportReviewMutation } from "@/hooks/review/use-report-review-mutation";
import { useStoreDetailQuery } from "@/hooks/store/use-store-detail-query";
import { useStoreReviewsQuery } from "@/hooks/store/use-store-reviews-query";
import { showErrorToast } from "@/utils/error-toast";

type ReviewMenu = { anchor: MenuAnchor; reviewId: string; mine: boolean };

/**
 * 리뷰 전체보기(NEW). 상세 시트의 [전체보기 >]로 진입하는 별도 화면.
 * 무한스크롤로 모든 리뷰를 이어붙여 보여준다.
 * 각 리뷰의 ⋯ → 본인 리뷰(mine)면 삭제, 남의 리뷰면 신고. 둘 다 실 API 연동.
 */
export default function StoreReviewsScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { data: place } = useStoreDetailQuery(placeId);
  const reviewsQuery = useStoreReviewsQuery(placeId);
  const deleteMutation = useDeleteReviewMutation();
  const reportMutation = useReportReviewMutation();

  const [menu, setMenu] = useState<ReviewMenu | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  // 신고 대상 reviewId — 메뉴를 닫은 뒤 모달 제출까지 유지해야 하므로 별도 보관.
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const reviews = reviewsQuery.data?.pages.flat() ?? [];

  const openProfile = (userId: string) =>
    router.push({ pathname: "/user/[userId]", params: { userId } });

  const openReport = () => {
    if (!menu) {
      return;
    }
    setReportTarget(menu.reviewId);
    setMenu(null);
    setReportOpen(true);
  };

  const submitReport = (reason: string) => {
    if (!reportTarget) {
      return;
    }
    const reviewId = reportTarget;
    setReportOpen(false);
    setReportTarget(null);
    reportMutation.mutate(
      { reviewId, reason },
      {
        onSuccess: () =>
          ToastAndroid.show("신고가 접수됐어요", ToastAndroid.SHORT),
        onError: (error) =>
          showErrorToast(error, "신고하지 못했어요.", {
            404: "이미 삭제된 리뷰예요",
            409: "이미 신고한 리뷰예요",
            429: "신고를 너무 많이 했어요. 잠시 후 다시 시도해주세요.",
          }),
      },
    );
  };

  const openDelete = () => {
    if (!menu) {
      return;
    }
    const { reviewId } = menu;
    setMenu(null);
    deleteMutation.mutate(
      { reviewId, storeId: placeId },
      {
        onSuccess: () =>
          ToastAndroid.show("리뷰를 삭제했어요", ToastAndroid.SHORT),
        onError: (error) => showErrorToast(error, "삭제하지 못했어요."),
      },
    );
  };

  if (reviewsQuery.isLoading) {
    return (
      <View style={styles.root}>
        <ScreenHeader title={place?.name ?? "리뷰"} />
        <LoadingView />
      </View>
    );
  }

  if (reviewsQuery.isError) {
    return (
      <View style={styles.root}>
        <ScreenHeader title={place?.name ?? "리뷰"} />
        <ErrorState
          message="리뷰를 불러오지 못했어요"
          onRetry={() => reviewsQuery.refetch()}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScreenHeader title={place?.name ?? "리뷰"} />

      <FlatList
        data={reviews}
        keyExtractor={(review) => review.id}
        renderItem={({ item }) => {
          const authorId = item.author?.userId;
          return (
            <View style={styles.rowPad}>
              <ReviewCard
                review={item}
                onPressAuthor={
                  authorId ? () => openProfile(authorId) : undefined
                }
                onMenu={(anchor) =>
                  setMenu({ anchor, reviewId: item.id, mine: item.mine })
                }
              />
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={[
          styles.list,
          reviews.length === 0 && styles.listEmpty,
          { paddingBottom: insets.bottom + Spacing.four },
        ]}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (reviewsQuery.hasNextPage && !reviewsQuery.isFetchingNextPage) {
            reviewsQuery.fetchNextPage();
          }
        }}
        ListHeaderComponent={
          reviews.length > 0 ? (
            <View style={styles.listHeader}>
              <ThemedText
                type="subtitle02"
                color={Palette.gray[700]}
                style={styles.rowPad}
              >
                전체 리뷰 {place?.reviewCount ?? reviews.length}건
                <ThemedText type="label03" color={Palette.gray[400]}>
                  {"  ·  최신순"}
                </ThemedText>
              </ThemedText>
            </View>
          ) : null
        }
        ListFooterComponent={
          reviewsQuery.isFetchingNextPage ? (
            <ActivityIndicator
              color={Palette.main[500]}
              style={styles.footerLoader}
            />
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            title="아직 리뷰가 없어요"
            subtitle="첫 리뷰를 남겨보세요!"
            actionLabel={null}
          />
        }
      />

      <PopoverMenu
        anchor={menu?.anchor ?? null}
        onClose={() => setMenu(null)}
        items={
          menu?.mine
            ? [
                {
                  label: "삭제",
                  Icon: Trash2,
                  onPress: openDelete,
                  destructive: true,
                },
              ]
            : [
                {
                  label: "신고",
                  Icon: Flag,
                  onPress: openReport,
                  destructive: true,
                },
              ]
        }
      />

      <ReportModal
        visible={reportOpen}
        onClose={() => {
          setReportOpen(false);
          setReportTarget(null);
        }}
        onSubmit={submitReport}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  list: {
    paddingTop: Spacing.three,
  },
  listEmpty: {
    flexGrow: 1,
  },
  rowPad: {
    paddingHorizontal: Spacing.four,
  },
  listHeader: {
    paddingVertical: Spacing.two,
  },
  separator: {
    height: 1,
    backgroundColor: Palette.border.disabled,
  },
  footerLoader: {
    paddingVertical: Spacing.four,
  },
});
