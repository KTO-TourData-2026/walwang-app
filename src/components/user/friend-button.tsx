import {
  Clock,
  UserRoundCheck,
  UserRoundPlus,
  UsersRound,
  type LucideIcon,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  ToastAndroid,
} from "react-native";

import { SessionExpiredError } from "@/api/http-error";
import { Palette } from "@/constants/theme";
import { useAcceptFriendRequestMutation } from "@/hooks/friend/use-accept-friend-request-mutation";
import { useSendFriendRequestMutation } from "@/hooks/friend/use-send-friend-request-mutation";
import type { UserRelation } from "@/types/profile";
import { friendErrorMessage } from "@/utils/friend";

type FriendButtonStyle = {
  label: string;
  Icon: LucideIcon;
  actionable: boolean;
};

const BUTTON: Record<Exclude<UserRelation, "ME">, FriendButtonStyle> = {
  NONE: {
    label: "친구 요청",
    Icon: UserRoundPlus,
    actionable: true,
  },
  REQUESTED: {
    label: "친구 요청됨",
    Icon: Clock,
    actionable: true,
  },
  RECEIVED: {
    label: "친구 요청 수락",
    Icon: UserRoundCheck,
    actionable: true,
  },
  FRIEND: {
    label: "친구",
    Icon: UsersRound,
    actionable: false,
  },
};

export function FriendButton({
  userId,
  relation,
  friendRequestId,
}: {
  userId: string;
  relation: Exclude<UserRelation, "ME">;
  friendRequestId: string | null;
}) {
  const sendMutation = useSendFriendRequestMutation(userId);
  const acceptMutation = useAcceptFriendRequestMutation(userId);
  const { label, Icon, actionable } = BUTTON[relation];
  const pending = sendMutation.isPending || acceptMutation.isPending;

  const accept = async (requestId: string) => {
    try {
      await acceptMutation.mutateAsync(requestId);
      ToastAndroid.show("친구가 됐어요!", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("친구 요청 수락 실패", friendErrorMessage(error));
    }
  };

  const send = async () => {
    try {
      const { status } = await sendMutation.mutateAsync();
      ToastAndroid.show(
        status === "ACCEPTED" ? "친구가 됐어요!" : "친구 요청을 보냈어요.",
        ToastAndroid.SHORT,
      );
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("친구 요청 실패", friendErrorMessage(error));
    }
  };

  const handlePress = () => {
    if (relation === "REQUESTED") {
      ToastAndroid.show(
        "친구 요청 수락을 기다리고 있어요.",
        ToastAndroid.SHORT,
      );
      return;
    }
    if (relation === "RECEIVED" && friendRequestId) {
      void accept(friendRequestId);
      return;
    }
    void send();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={!actionable || pending}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !actionable || pending, busy: pending }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {pending ? (
        <ActivityIndicator color={Palette.main[400]} />
      ) : (
        <Icon size={24} color={Palette.main[400]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.85,
  },
});
