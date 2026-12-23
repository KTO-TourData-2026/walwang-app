import { useState } from "react";

import { useLocalSearchParams, useRouter } from "expo-router";
import { Dog } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { hasStatus } from "@/api/http-error";
import { DiarySection } from "@/components/stamp/diary-section";
import { LikeCount } from "@/components/stamp/like-button";
import { StampDetail } from "@/components/stamp/stamp-detail";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { ScreenHeader } from "@/components/ui/screen-header";
import { Palette } from "@/constants/theme";
import { usePassportDetailQuery } from "@/hooks/user/use-passport-detail-query";
import { formatReviewDate } from "@/utils/date";

export default function MyStampScreen() {
  const router = useRouter();
  const { stampId } = useLocalSearchParams<{ stampId: string }>();
  const [editing, setEditing] = useState(false);
  const {
    data: stamp,
    error,
    isLoading,
    refetch,
  } = usePassportDetailQuery(stampId);

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={stamp ? formatReviewDate(stamp.createdAt) : undefined}
      />
      {isLoading ? (
        <LoadingView />
      ) : hasStatus(error, 404) ? (
        <EmptyState
          Icon={Dog}
          title="도장 정보를 찾을 수 없어요"
          actionLabel="뒤로가기"
          onAction={() => router.back()}
        />
      ) : stamp ? (
        <StampDetail
          stamp={stamp}
          editing={editing}
          diary={
            <DiarySection
              passportId={stamp.id}
              diary={stamp.diary}
              editing={editing}
              onEditingChange={setEditing}
            />
          }
          like={<LikeCount count={stamp.likeCount} />}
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
