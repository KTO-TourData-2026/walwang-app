import { useRef, useState } from "react";

import { useRouter } from "expo-router";
import { Ban, MoreVertical } from "lucide-react-native";
import { Alert, Pressable, ToastAndroid, type View } from "react-native";

import { SessionExpiredError } from "@/api/http-error";
import { PopoverMenu, type MenuAnchor } from "@/components/ui/popover-menu";
import { BlockModal } from "@/components/user/block-modal";
import { Palette } from "@/constants/theme";
import { useBlockUserMutation } from "@/hooks/friend/use-block-user-mutation";
import { friendErrorMessage } from "@/utils/friend";

export function ProfileMenu({
  userId,
  nickname,
}: {
  userId: string;
  nickname: string;
}) {
  const router = useRouter();
  const blockMutation = useBlockUserMutation(userId);
  const buttonRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);

  const openMenu = () => {
    buttonRef.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );
  };

  const handleBlock = async () => {
    try {
      await blockMutation.mutateAsync();
      setBlockOpen(false);
      ToastAndroid.show(`${nickname}님을 차단했어요.`, ToastAndroid.SHORT);
      router.back();
    } catch (error) {
      setBlockOpen(false);
      if (error instanceof SessionExpiredError) return;
      Alert.alert("차단 실패", friendErrorMessage(error));
    }
  };

  return (
    <>
      <Pressable
        ref={buttonRef}
        onPress={openMenu}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="프로필 더보기"
      >
        <MoreVertical size={20} color={Palette.gray[400]} />
      </Pressable>
      <PopoverMenu
        anchor={anchor}
        onClose={() => setAnchor(null)}
        items={[
          {
            label: "차단",
            Icon: Ban,
            onPress: () => {
              setAnchor(null);
              setBlockOpen(true);
            },
            destructive: true,
          },
        ]}
      />
      <BlockModal
        nickname={nickname}
        visible={blockOpen}
        loading={blockMutation.isPending}
        onClose={() => {
          if (!blockMutation.isPending) {
            setBlockOpen(false);
          }
        }}
        onConfirm={handleBlock}
      />
    </>
  );
}
