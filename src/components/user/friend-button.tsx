import {
  Clock,
  UserRoundCheck,
  UserRoundPlus,
  UsersRound,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, StyleSheet, ToastAndroid } from "react-native";

import { Palette } from "@/constants/theme";
import type { UserRelation } from "@/types/profile";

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
    actionable: false,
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
  relation,
}: {
  relation: Exclude<UserRelation, "ME">;
}) {
  const { label, Icon, actionable } = BUTTON[relation];

  // TODO(KAN-139): 친구 요청·수락 API 연결
  const handlePress = () =>
    ToastAndroid.show("친구 기능은 준비 중이에요.", ToastAndroid.SHORT);

  return (
    <Pressable
      onPress={handlePress}
      disabled={!actionable}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !actionable }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon size={24} color={Palette.main[400]} />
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
