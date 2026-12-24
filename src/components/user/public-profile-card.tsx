import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Avatar } from "@/components/ui/avatar";
import { FriendButton } from "@/components/user/friend-button";
import { ProfileMenu } from "@/components/user/profile-menu";
import { Palette, Radius, Spacing } from "@/constants/theme";
import type { PublicProfile } from "@/types/profile";

export function PublicProfileCard({ profile }: { profile: PublicProfile }) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.avatarRing}>
          <Avatar url={profile.profileImageUrl} size={56} />
        </View>
        <ThemedText
          type="subtitle01"
          color={Palette.gray[700]}
          style={styles.name}
        >
          {profile.nickname}
        </ThemedText>
        {profile.relation === "ME" ? null : (
          <View style={styles.actions}>
            <FriendButton
              // 관계가 바뀌면 이전 요청의 Idempotency-Key를 버린다.
              key={profile.relation}
              userId={profile.userId}
              relation={profile.relation}
              friendRequestId={profile.friendRequestId}
            />
            <ProfileMenu userId={profile.userId} nickname={profile.nickname} />
          </View>
        )}
      </View>

      <View style={styles.stats}>
        <Stat label="쓴 리뷰" value={profile.reviewCount} />
        <View style={styles.divider} />
        <Stat label="모은 도장" value={profile.stampCount} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="label05" color={Palette.gray[500]}>
        {label}
      </ThemedText>
      <ThemedText type="head03" color={Palette.gray[700]}>
        {value}
      </ThemedText>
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
  },
  stat: {
    flex: 1,
    gap: Spacing.two,
  },
  divider: {
    width: 1,
    alignSelf: "stretch",
    marginHorizontal: Spacing.three,
    backgroundColor: Palette.border.disabled,
  },
});
