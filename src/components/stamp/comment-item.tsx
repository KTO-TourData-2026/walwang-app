import { useRef } from "react";

import { MoreVertical } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Avatar } from "@/components/ui/avatar";
import type { MenuAnchor } from "@/components/ui/popover-menu";
import { Palette, Spacing } from "@/constants/theme";
import type { PassportComment } from "@/types/passport";
import { formatReviewDate } from "@/utils/date";

export function CommentItem({
  comment,
  onPressAuthor,
  onMenu,
}: {
  comment: PassportComment;
  onPressAuthor: () => void;
  onMenu: (anchor: MenuAnchor) => void;
}) {
  const menuRef = useRef<View>(null);
  const { nickname, profileImageUrl } = comment.author;

  const openMenu = () =>
    menuRef.current?.measureInWindow((x, y, width, height) =>
      onMenu({ x, y, width, height }),
    );

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPressAuthor}
        accessibilityRole="button"
        accessibilityLabel={`${nickname} 프로필 보기`}
      >
        <Avatar url={profileImageUrl} size={36} />
      </Pressable>

      <View style={styles.body}>
        <View style={styles.nameRow}>
          <ThemedText
            type="subtitle04"
            color={Palette.gray[700]}
            numberOfLines={1}
            style={styles.name}
            onPress={onPressAuthor}
          >
            {nickname}
          </ThemedText>
          <ThemedText type="label06" color={Palette.gray[400]}>
            {formatReviewDate(comment.createdAt)}
          </ThemedText>
        </View>
        <ThemedText type="label04" color={Palette.gray[700]}>
          {comment.content}
        </ThemedText>
      </View>

      <Pressable
        ref={menuRef}
        onPress={openMenu}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="댓글 더보기"
        style={styles.menuButton}
      >
        <MoreVertical size={18} color={Palette.gray[300]} strokeWidth={1.75} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
  },
  body: {
    flex: 1,
    gap: Spacing.half,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  name: {
    flexShrink: 1,
  },
  menuButton: {
    alignSelf: "flex-start",
    padding: Spacing.half,
  },
});
