import { useRouter } from "expo-router";
import { UserRoundPlus } from "lucide-react-native";
import { Alert, StyleSheet, ToastAndroid, View } from "react-native";

import { SessionExpiredError } from "@/api/http-error";
import { PagedList } from "@/components/friend/paged-list";
import { RowButton } from "@/components/friend/row-button";
import { UserRow } from "@/components/friend/user-row";
import { Spacing } from "@/constants/theme";
import { useAcceptFriendRequestMutation } from "@/hooks/friend/use-accept-friend-request-mutation";
import { useDeleteFriendRequestMutation } from "@/hooks/friend/use-delete-friend-request-mutation";
import { useFriendRequestsQuery } from "@/hooks/friend/use-friend-requests-query";
import type { FriendRequest, FriendRequestBox } from "@/types/friend";
import { formatReviewDate } from "@/utils/date";
import { friendErrorMessage } from "@/utils/friend";

export function FriendRequestList({ box }: { box: FriendRequestBox }) {
  const query = useFriendRequestsQuery(box);
  return (
    <PagedList
      query={query}
      keyExtractor={(request) => request.requestId}
      renderItem={(request) => <FriendRequestRow request={request} box={box} />}
      errorMessage="친구 요청을 불러오지 못했어요"
      emptyIcon={UserRoundPlus}
      emptyTitle={
        box === "received" ? "받은 요청이 없어요" : "보낸 요청이 없어요"
      }
    />
  );
}

function FriendRequestRow({
  request,
  box,
}: {
  request: FriendRequest;
  box: FriendRequestBox;
}) {
  const router = useRouter();
  const { requestId, user } = request;
  const acceptMutation = useAcceptFriendRequestMutation(user.userId);
  const deleteMutation = useDeleteFriendRequestMutation(user.userId);
  const received = box === "received";

  const accept = async () => {
    try {
      await acceptMutation.mutateAsync(requestId);
      ToastAndroid.show("친구가 됐어요!", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("친구 요청 수락 실패", friendErrorMessage(error));
    }
  };

  const remove = async () => {
    const action = received ? "거절" : "취소";
    try {
      await deleteMutation.mutateAsync(requestId);
      ToastAndroid.show(`친구 요청을 ${action}했어요.`, ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert(`친구 요청 ${action} 실패`, friendErrorMessage(error));
    }
  };

  return (
    <UserRow
      nickname={user.nickname}
      profileImageUrl={user.profileImageUrl}
      description={formatReviewDate(request.createdAt)}
      onPress={() =>
        router.push({
          pathname: "/user/[userId]",
          params: { userId: user.userId },
        })
      }
      right={
        <View style={styles.actions}>
          <RowButton
            label={received ? "거절" : "취소"}
            variant="secondary"
            onPress={remove}
            loading={deleteMutation.isPending}
            disabled={acceptMutation.isPending}
          />
          {received ? (
            <RowButton
              label="수락"
              variant="main"
              onPress={accept}
              loading={acceptMutation.isPending}
              disabled={deleteMutation.isPending}
            />
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: Spacing.two,
  },
});
