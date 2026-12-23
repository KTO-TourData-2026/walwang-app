import { useEffect, useRef, useState, type ReactNode } from "react";

import { useRouter } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { Flag, MessageCircle, Trash2 } from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hasStatus } from "@/api/http-error";
import { ReportModal } from "@/components/review/report-modal";
import { CommentComposer } from "@/components/stamp/comment-composer";
import { CommentItem } from "@/components/stamp/comment-item";
import { StampSummary } from "@/components/stamp/stamp-summary";
import { ThemedText } from "@/components/themed-text";
import { ErrorState } from "@/components/ui/error-state";
import {
  PopoverMenu,
  type MenuAnchor,
  type PopoverMenuItem,
} from "@/components/ui/popover-menu";
import { Palette, Spacing } from "@/constants/theme";
import { useDeleteCommentMutation } from "@/hooks/passport/use-delete-comment-mutation";
import { usePassportCommentsQuery } from "@/hooks/passport/use-passport-comments-query";
import { useReportCommentMutation } from "@/hooks/passport/use-report-comment-mutation";
import type { PassportComment } from "@/types/passport";
import type { PassportStamp } from "@/types/user";

type CommentMenu = { anchor: MenuAnchor; comment: PassportComment };

function reportErrorMessage(error: unknown): string {
  if (hasStatus(error, 404)) {
    return "이미 삭제된 댓글이에요";
  }
  if (hasStatus(error, 409)) {
    return "이미 신고한 댓글이에요";
  }
  if (hasStatus(error, 429)) {
    return "신고를 너무 많이 했어요. 잠시 후 다시 시도해주세요.";
  }
  return "신고하지 못했어요";
}

/** 도장 상세 본문(내 도장·다른 사용자의 도장 공용). 일기·좋아요는 화면마다 달라 밖에서 넘긴다. */
export function StampDetail({
  stamp,
  diary,
  like,
  canComment = false,
  editing = false,
  onCommentsChange,
}: {
  stamp: PassportStamp;
  diary?: ReactNode;
  like: ReactNode;
  /** 내 도장에는 댓글을 쓸 수 없다. */
  canComment?: boolean;
  /** 일기 작성 중이면 키보드에 맞춰 작성란으로 스크롤한다. */
  editing?: boolean;
  /** 댓글을 쓰거나 지운 뒤 도장 상세의 댓글 수를 다시 받는다. */
  onCommentsChange: () => void;
}) {
  const router = useRouter();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<PassportComment>>(null);
  const diaryY = useRef(0);

  // 좋아요·댓글은 일기가 있는 도장에만 보여준다.
  const hasDiary = Boolean(stamp.diary);
  const commentsQuery = usePassportCommentsQuery(stamp.id, hasDiary);
  const deleteMutation = useDeleteCommentMutation(stamp.id);
  const reportMutation = useReportCommentMutation();
  const [menu, setMenu] = useState<CommentMenu | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const comments = hasDiary
    ? (commentsQuery.data?.pages.flatMap((page) => page.items) ?? [])
    : [];
  const unavailable =
    hasStatus(commentsQuery.error, 403) || hasStatus(commentsQuery.error, 404);
  const showComposer = canComment && hasDiary && !unavailable;

  // 키보드가 올라오면 목록이 줄어들어 작성란이 가려지므로 작성란 위치로 맞춘다.
  useEffect(() => {
    if (!editing) {
      return;
    }
    const subscription = Keyboard.addListener("keyboardDidShow", () => {
      setTimeout(
        () =>
          listRef.current?.scrollToOffset({
            offset: Math.max(0, diaryY.current - Spacing.three),
            animated: true,
          }),
        100,
      );
    });
    return () => subscription.remove();
  }, [editing]);

  // 댓글은 오래된 순이라, 방금 쓴 댓글이 있는 끝 페이지까지 불러온 뒤 맨 아래로 내린다.
  const showNewComment = async () => {
    onCommentsChange();
    let { data, isError } = await commentsQuery.refetch();
    while (!isError && data?.pages.at(-1)?.hasNext) {
      ({ data, isError } = await commentsQuery.fetchNextPage());
    }
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const removeComment = (commentId: string) =>
    deleteMutation.mutate(commentId, {
      onSuccess: () =>
        ToastAndroid.show("댓글을 삭제했어요", ToastAndroid.SHORT),
      onError: (error) =>
        ToastAndroid.show(
          hasStatus(error, 404)
            ? "이미 삭제된 댓글이에요"
            : "삭제하지 못했어요",
          ToastAndroid.SHORT,
        ),
      onSettled: onCommentsChange,
    });

  const confirmDelete = (commentId: string) => {
    setMenu(null);
    Alert.alert("댓글 삭제", "댓글을 삭제할까요?", [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: () => removeComment(commentId),
      },
    ]);
  };

  const submitReport = (reason: string) => {
    if (!reportTarget) {
      return;
    }
    const commentId = reportTarget;
    setReportTarget(null);
    reportMutation.mutate(
      { commentId, reason },
      {
        onSuccess: () =>
          ToastAndroid.show("신고가 접수됐어요", ToastAndroid.SHORT),
        onError: (error) => {
          ToastAndroid.show(reportErrorMessage(error), ToastAndroid.SHORT);
          if (hasStatus(error, 404)) {
            void commentsQuery.refetch();
            onCommentsChange();
          }
        },
      },
    );
  };

  const menuItems: PopoverMenuItem[] = [];
  if (menu?.comment.deletable) {
    menuItems.push({
      label: "삭제",
      Icon: Trash2,
      onPress: () => confirmDelete(menu.comment.id),
      destructive: true,
    });
  }
  if (menu && !menu.comment.mine) {
    menuItems.push({
      label: "신고",
      Icon: Flag,
      onPress: () => {
        setReportTarget(menu.comment.id);
        setMenu(null);
      },
      destructive: true,
    });
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <FlatList
        ref={listRef}
        data={comments}
        keyExtractor={(comment) => comment.id}
        renderItem={({ item }) => (
          <CommentItem
            comment={item}
            onPressAuthor={() =>
              router.push({
                pathname: "/user/[userId]",
                params: { userId: item.author.userId },
              })
            }
            onMenu={(anchor) => setMenu({ anchor, comment: item })}
          />
        )}
        contentContainerStyle={{
          paddingBottom: Spacing.four + (showComposer ? 0 : insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (
            hasDiary &&
            commentsQuery.hasNextPage &&
            !commentsQuery.isFetching
          ) {
            void commentsQuery.fetchNextPage();
          }
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <StampSummary
              stamp={stamp}
              onPressStore={() =>
                router.push({
                  pathname: "/store/[placeId]",
                  params: { placeId: stamp.storeId },
                })
              }
            />
            {diary ? (
              <View
                onLayout={(event) => {
                  diaryY.current = event.nativeEvent.layout.y;
                }}
              >
                {diary}
              </View>
            ) : null}
            {hasDiary ? (
              <View style={styles.reactions}>
                {like}
                <View
                  style={styles.commentCount}
                  accessible
                  accessibilityLabel={`댓글 ${stamp.commentCount}개`}
                >
                  <MessageCircle size={20} color={Palette.gray[400]} />
                  <ThemedText type="label03" color={Palette.gray[500]}>
                    {stamp.commentCount}
                  </ThemedText>
                </View>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !hasDiary ? null : commentsQuery.isLoading ? (
            <ActivityIndicator
              color={Palette.main[500]}
              style={styles.commentState}
            />
          ) : commentsQuery.isError ? (
            <ErrorState
              message={
                unavailable
                  ? "볼 수 없는 도장이에요"
                  : "댓글을 불러오지 못했어요"
              }
              onRetry={unavailable ? undefined : () => commentsQuery.refetch()}
              style={styles.commentState}
            />
          ) : null
        }
        ListFooterComponent={
          commentsQuery.isFetchingNextPage ? (
            <ActivityIndicator
              color={Palette.main[500]}
              style={styles.footerLoader}
            />
          ) : null
        }
      />

      {showComposer ? (
        <CommentComposer
          passportId={stamp.id}
          onCreated={() => void showNewComment()}
          onUnavailable={onCommentsChange}
        />
      ) : null}

      <PopoverMenu
        anchor={menu?.anchor ?? null}
        items={menuItems}
        onClose={() => setMenu(null)}
      />
      <ReportModal
        visible={reportTarget !== null}
        target="댓글"
        onClose={() => setReportTarget(null)}
        onSubmit={submitReport}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    gap: Spacing.three,
    padding: Spacing.four,
    paddingBottom: Spacing.two,
  },
  reactions: {
    flexDirection: "row",
    gap: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: Palette.border.disabled,
  },
  commentCount: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  commentState: {
    paddingVertical: Spacing.five,
  },
  footerLoader: {
    paddingVertical: Spacing.three,
  },
});
