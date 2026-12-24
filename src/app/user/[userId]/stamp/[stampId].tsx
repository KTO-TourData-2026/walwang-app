import { useLocalSearchParams, useRouter } from "expo-router";
import { Lock } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { hasStatus } from "@/api/http-error";
import { DiaryText } from "@/components/stamp/diary-section";
import { LikeButton } from "@/components/stamp/like-button";
import { StampDetail } from "@/components/stamp/stamp-detail";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { ScreenHeader } from "@/components/ui/screen-header";
import { Palette } from "@/constants/theme";
import { usePublicPassportDetailQuery } from "@/hooks/profile/use-public-passport-detail-query";
import { formatReviewDate } from "@/utils/date";

export default function UserStampScreen() {
  const router = useRouter();
  const { userId, stampId } = useLocalSearchParams<{
    userId: string;
    stampId: string;
  }>();
  const {
    data: stamp,
    error,
    isLoading,
    refetch,
  } = usePublicPassportDetailQuery(userId, stampId);
  // 비공개(403)와 없는 도장·차단(404)을 구분해 알리지 않는다.
  const unavailable = hasStatus(error, 403) || hasStatus(error, 404);

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={stamp ? formatReviewDate(stamp.createdAt) : undefined}
      />
      {isLoading ? (
        <LoadingView />
      ) : unavailable ? (
        <EmptyState
          Icon={Lock}
          title="볼 수 없는 도장이에요"
          actionLabel="뒤로가기"
          onAction={() => router.back()}
        />
      ) : stamp ? (
        <StampDetail
          stamp={stamp}
          canComment
          diary={stamp.diary ? <DiaryText diary={stamp.diary} /> : null}
          like={
            <LikeButton
              userId={userId}
              passportId={stamp.id}
              liked={stamp.liked}
              count={stamp.likeCount}
            />
          }
          onCommentsChange={() => void refetch()}
        />
      ) : (
        <ErrorState
          message="도장을 불러오지 못했어요"
          onRetry={() => refetch()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
});
