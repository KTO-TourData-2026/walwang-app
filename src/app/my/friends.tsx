import { useRef, useState } from "react";

import { useLocalSearchParams, useRouter } from "expo-router";
import { Ban, MoreVertical, UserRoundPlus } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { FriendList } from "@/components/friend/friend-list";
import { FriendRequestList } from "@/components/friend/friend-request-list";
import { PopoverMenu, type MenuAnchor } from "@/components/ui/popover-menu";
import { ScreenHeader } from "@/components/ui/screen-header";
import {
  SegmentedControl,
  type SegmentOption,
} from "@/components/ui/segmented-control";
import { Palette, Spacing } from "@/constants/theme";
import type { FriendRequestBox } from "@/types/friend";

type FriendTab = "friends" | FriendRequestBox;

const TABS: SegmentOption<FriendTab>[] = [
  { value: "friends", label: "친구" },
  { value: "received", label: "받은 요청" },
  { value: "sent", label: "보낸 요청" },
];

export default function FriendsScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const menuRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const [tab, setTab] = useState<FriendTab>(
    params.tab === "received" ? "received" : "friends",
  );

  const openMenu = () =>
    menuRef.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );

  return (
    <View style={styles.root}>
      <ScreenHeader
        right={
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push("/my/add-friend")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="친구 추가"
            >
              <UserRoundPlus size={22} color={Palette.main[500]} />
            </Pressable>
            <Pressable
              ref={menuRef}
              onPress={openMenu}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="더보기"
            >
              <MoreVertical size={20} color={Palette.gray[400]} />
            </Pressable>
          </View>
        }
      />
      <View style={styles.tabs}>
        <SegmentedControl options={TABS} value={tab} onChange={setTab} />
      </View>
      {tab === "friends" ? (
        <FriendList />
      ) : (
        <FriendRequestList key={tab} box={tab} />
      )}
      <PopoverMenu
        anchor={anchor}
        onClose={() => setAnchor(null)}
        items={[
          {
            label: "차단 목록",
            Icon: Ban,
            onPress: () => {
              setAnchor(null);
              router.push("/my/blocks");
            },
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  tabs: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
});
