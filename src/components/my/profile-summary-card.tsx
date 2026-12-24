import { ChevronRight, Settings } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Avatar } from "@/components/ui/avatar";
import { Palette, Radius, Spacing } from "@/constants/theme";
import type { UserSummary } from "@/types/user";

export function ProfileSummaryCard({
  user,
  onPressReviews,
  onPressFriends,
  onOpenSettings,
}: {
  user: UserSummary;
  onPressReviews: () => void;
  onPressFriends: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.avatarRing}>
          <Avatar url={user.profileImageUrl} size={56} />
        </View>
        <ThemedText
          type="subtitle01"
          color={Palette.gray[700]}
          style={styles.name}
        >
          {user.nickname}
        </ThemedText>
        <Pressable
          onPress={onOpenSettings}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="프로필 편집"
        >
          <Settings size={20} color={Palette.main[500]} />
        </Pressable>
      </View>

      <View style={styles.stats}>
        <Pressable
          style={styles.stat}
          onPress={onPressReviews}
          accessibilityRole="button"
          accessibilityLabel="내가 쓴 리뷰 목록 보기"
        >
          <View style={styles.statLabelRow}>
            <ThemedText type="label05" color={Palette.gray[500]}>
              내가 쓴 리뷰
            </ThemedText>
            <ChevronRight size={14} color={Palette.gray[400]} />
          </View>
          <ThemedText type="head03" color={Palette.gray[700]}>
            {user.reviewCount}
          </ThemedText>
        </Pressable>

        <View style={styles.divider} />

        <View style={styles.stat}>
          <ThemedText type="label05" color={Palette.gray[500]}>
            모은 도장
          </ThemedText>
          <ThemedText type="head03" color={Palette.gray[700]}>
            {user.stampCount}
          </ThemedText>
        </View>

        <View style={styles.divider} />

        <Pressable
          style={styles.stat}
          onPress={onPressFriends}
          accessibilityRole="button"
          accessibilityLabel={
            user.hasUnreadFriendRequest
              ? "친구 보기, 새 친구 요청 있음"
              : "친구 보기"
          }
        >
          <View style={styles.statLabelRow}>
            <ThemedText type="label05" color={Palette.gray[500]}>
              친구
            </ThemedText>
            {user.hasUnreadFriendRequest ? (
              <View style={styles.unreadDot} />
            ) : null}
            <ChevronRight size={14} color={Palette.gray[400]} />
          </View>
          <ThemedText type="head03" color={Palette.gray[700]}>
            {user.friendCount}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.four,
    padding: Spacing.four,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Palette.border.disabled,
    backgroundColor: Palette.background.base,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  avatarRing: {
    borderWidth: 2,
    borderColor: Palette.main[400],
    borderRadius: Radius.pill,
  },
  name: {
    flex: 1,
    marginLeft: Spacing.one,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
  },
  stat: {
    flex: 1,
    gap: Spacing.two,
  },
  statLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.half,
  },
  unreadDot: {
    width: 6,
    height: 6,
    marginLeft: 1,
    marginRight: -1,
    transform: [{ translateY: -4 }],
    borderRadius: Radius.pill,
    backgroundColor: Palette.error[300],
  },
  divider: {
    width: 1,
    alignSelf: "stretch",
    marginHorizontal: Spacing.three,
    backgroundColor: Palette.border.disabled,
  },
});
