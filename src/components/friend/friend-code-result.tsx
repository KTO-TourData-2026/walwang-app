import { Alert, StyleSheet, ToastAndroid } from "react-native";

import { SessionExpiredError } from "@/api/http-error";
import { RowButton } from "@/components/friend/row-button";
import { UserRow } from "@/components/friend/user-row";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useSendFriendRequestMutation } from "@/hooks/friend/use-send-friend-request-mutation";
import type { FriendCodeUser } from "@/types/friend";
import type { UserRelation } from "@/types/profile";
import { friendErrorMessage } from "@/utils/friend";

const DESCRIPTION: Record<UserRelation, string | undefined> = {
  ME: "내 친구 코드예요",
  FRIEND: "이미 친구예요",
  REQUESTED: "친구 요청을 보냈어요",
  RECEIVED: "나에게 친구 요청을 보냈어요",
  NONE: undefined,
};

export function FriendCodeResult({
  user,
  onPress,
  onRelationChange,
  onConflict,
}: {
  user: FriendCodeUser;
  onPress: () => void;
  onRelationChange: (relation: UserRelation) => void;
  onConflict: (error: unknown) => void;
}) {
  const mutation = useSendFriendRequestMutation(user.userId);
  const { relation } = user;

  const send = async () => {
    try {
      const { status } = await mutation.mutateAsync();
      const accepted = status === "ACCEPTED";
      onRelationChange(accepted ? "FRIEND" : "REQUESTED");
      ToastAndroid.show(
        accepted ? "친구가 됐어요!" : "친구 요청을 보냈어요.",
        ToastAndroid.SHORT,
      );
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("친구 요청 실패", friendErrorMessage(error));
      onConflict(error);
    }
  };

  return (
    <UserRow
      nickname={user.nickname}
      profileImageUrl={user.profileImageUrl}
      description={DESCRIPTION[relation]}
      onPress={relation === "ME" ? undefined : onPress}
      style={styles.card}
      right={
        relation === "NONE" || relation === "RECEIVED" ? (
          <RowButton
            label={relation === "RECEIVED" ? "수락" : "친구 요청"}
            variant="main"
            onPress={send}
            loading={mutation.isPending}
          />
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Palette.border.disabled,
  },
});
