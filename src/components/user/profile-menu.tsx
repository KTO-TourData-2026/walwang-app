import { useRef, useState } from "react";

import { Ban, MoreVertical } from "lucide-react-native";
import { Pressable, ToastAndroid, type View } from "react-native";

import { PopoverMenu, type MenuAnchor } from "@/components/ui/popover-menu";
import { BlockModal } from "@/components/user/block-modal";
import { Palette } from "@/constants/theme";

export function ProfileMenu({ nickname }: { nickname: string }) {
  const buttonRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);

  const openMenu = () => {
    buttonRef.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );
  };

  // TODO(KAN-139): 차단 API 연결
  const handleBlock = () => {
    setBlockOpen(false);
    ToastAndroid.show("차단 기능은 준비 중이에요.", ToastAndroid.SHORT);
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
        onClose={() => setBlockOpen(false)}
        onConfirm={handleBlock}
      />
    </>
  );
}
