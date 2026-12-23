import { useRef, useState } from "react";

import { useRouter } from "expo-router";
import { MoreVertical, UserRoundMinus, UsersRound } from "lucide-react-native";
import { Alert, Pressable, ToastAndroid, type View } from "react-native";

import { SessionExpiredError } from "@/api/http-error";
import { PagedList } from "@/components/friend/paged-list";
import { UserRow } from "@/components/friend/user-row";
import { PopoverMenu, type MenuAnchor } from "@/components/ui/popover-menu";
import { Palette } from "@/constants/theme";
import { useDeleteFriendMutation } from "@/hooks/friend/use-delete-friend-mutation";
import { useFriendsQuery } from "@/hooks/friend/use-friends-query";
import type { Friend } from "@/types/friend";
import { friendErrorMessage } from "@/utils/friend";

export function FriendList() {
  const query = useFriendsQuery();
  return (
    <PagedList
      query={query}
      keyExtractor={(friend) => friend.userId}
      renderItem={(friend) => <FriendRow friend={friend} />}
      errorMessage="친구 목록을 불러오지 못했어요"
      emptyIcon={UsersRound}
      emptyTitle="아직 친구가 없어요"
      emptySubtitle="친구 코드로 친구를 추가해보세요"
    />
  );
}

function FriendRow({ friend }: { friend: Friend }) {
  const router = useRouter();
  const menuRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const deleteMutation = useDeleteFriendMutation(friend.userId);

  const openMenu = () =>
    menuRef.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );

  const remove = async () => {
    try {
      await deleteMutation.mutateAsync();
      ToastAndroid.show("친구를 삭제했어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("친구 삭제 실패", friendErrorMessage(error));
    }
  };

  const confirmRemove = () => {
    setAnchor(null);
    Alert.alert("친구 삭제", `${friend.nickname}님을 친구에서 삭제할까요?`, [
      { text: "취소", style: "cancel" },
      { text: "삭제", style: "destructive", onPress: remove },
    ]);
  };

  return (
    <>
      <UserRow
        nickname={friend.nickname}
        profileImageUrl={friend.profileImageUrl}
        description={`모은 도장 ${friend.stampCount}`}
        onPress={() =>
          router.push({
            pathname: "/user/[userId]",
            params: { userId: friend.userId },
          })
        }
        right={
          <Pressable
            ref={menuRef}
            onPress={openMenu}
            disabled={deleteMutation.isPending}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${friend.nickname}님 더보기`}
          >
            <MoreVertical size={20} color={Palette.gray[400]} />
          </Pressable>
        }
      />
      <PopoverMenu
        anchor={anchor}
        onClose={() => setAnchor(null)}
        items={[
          {
            label: "친구 삭제",
            Icon: UserRoundMinus,
            onPress: confirmRemove,
            destructive: true,
          },
        ]}
      />
    </>
  );
}
