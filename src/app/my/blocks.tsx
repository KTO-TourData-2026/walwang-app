import { Ban } from "lucide-react-native";
import { Alert, StyleSheet, ToastAndroid, View } from "react-native";

import { SessionExpiredError } from "@/api/http-error";
import { PagedList } from "@/components/friend/paged-list";
import { RowButton } from "@/components/friend/row-button";
import { UserRow } from "@/components/friend/user-row";
import { ScreenHeader } from "@/components/ui/screen-header";
import { Palette } from "@/constants/theme";
import { useBlocksQuery } from "@/hooks/friend/use-blocks-query";
import { useUnblockUserMutation } from "@/hooks/friend/use-unblock-user-mutation";
import type { BlockedUser } from "@/types/friend";
import { formatReviewDate } from "@/utils/date";
import { friendErrorMessage } from "@/utils/friend";

export default function BlocksScreen() {
  const query = useBlocksQuery();
  return (
    <View style={styles.root}>
      <ScreenHeader />
      <PagedList
        query={query}
        keyExtractor={(user) => user.userId}
        renderItem={(user) => <BlockRow user={user} />}
        errorMessage="차단 목록을 불러오지 못했어요"
        emptyIcon={Ban}
        emptyTitle="차단한 사용자가 없어요"
      />
    </View>
  );
}

function BlockRow({ user }: { user: BlockedUser }) {
  const mutation = useUnblockUserMutation(user.userId);

  const unblock = async () => {
    try {
      await mutation.mutateAsync();
      ToastAndroid.show("차단을 해제했어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("차단 해제 실패", friendErrorMessage(error));
    }
  };

  const confirmUnblock = () =>
    Alert.alert(
      "차단 해제",
      `${user.nickname}님의 차단을 해제할까요?\n삭제된 친구 관계는 되돌아오지 않아요.`,
      [
        { text: "취소", style: "cancel" },
        { text: "해제", onPress: unblock },
      ],
    );

  return (
    <UserRow
      nickname={user.nickname}
      profileImageUrl={null}
      description={`${formatReviewDate(user.blockedAt)} 차단`}
      right={
        <RowButton
          label="해제"
          variant="secondary"
          onPress={confirmUnblock}
          loading={mutation.isPending}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
});
