import { useRef, useState } from "react";

import * as ImagePicker from "expo-image-picker";
import { ImageUp, Pencil, Trash2 } from "lucide-react-native";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";

import { SessionExpiredError, toUserMessage } from "@/api/http-error";
import { Avatar } from "@/components/ui/avatar";
import { PopoverMenu, type MenuAnchor } from "@/components/ui/popover-menu";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useDeleteProfileImageMutation } from "@/hooks/user/use-delete-profile-image-mutation";
import { useUploadProfileImageMutation } from "@/hooks/user/use-upload-profile-image-mutation";

export function ProfilePhotoSection({ url }: { url: string | null }) {
  const uploadMutation = useUploadProfileImageMutation();
  const deleteMutation = useDeleteProfileImageMutation();
  const badgeRef = useRef<View>(null);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const isPending = uploadMutation.isPending || deleteMutation.isPending;

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
      });
      const uri = result.assets?.[0]?.uri;
      if (!uri) {
        return;
      }
      await uploadMutation.mutateAsync(uri);
      ToastAndroid.show("프로필 사진이 변경되었어요!", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("사진 등록 실패", toUserMessage(error));
    }
  };

  const deletePhoto = async () => {
    try {
      await deleteMutation.mutateAsync();
      ToastAndroid.show("프로필 사진을 삭제했어요.", ToastAndroid.SHORT);
    } catch (error) {
      if (error instanceof SessionExpiredError) return;
      Alert.alert("사진 삭제 실패", toUserMessage(error));
    }
  };

  const confirmDelete = () => {
    Alert.alert("프로필 사진 삭제", "프로필 사진을 삭제할까요?", [
      { text: "취소", style: "cancel" },
      { text: "삭제", style: "destructive", onPress: deletePhoto },
    ]);
  };

  const handlePress = () => {
    if (!url) {
      void pickPhoto();
      return;
    }
    badgeRef.current?.measureInWindow((x, y, width, height) =>
      setMenuAnchor({ x, y, width, height }),
    );
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handlePress}
        disabled={isPending}
        accessibilityRole="button"
        accessibilityLabel={url ? "프로필 사진 편집" : "프로필 사진 등록"}
        accessibilityState={{ disabled: isPending, busy: isPending }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <View style={styles.ring}>
          <Avatar url={url} size={88} />
          {isPending ? (
            <View style={styles.loading}>
              <ActivityIndicator color={Palette.white} />
            </View>
          ) : null}
        </View>
        <View ref={badgeRef} collapsable={false} style={styles.badge}>
          <Pencil size={14} color={Palette.white} />
        </View>
      </Pressable>

      <PopoverMenu
        anchor={menuAnchor}
        onClose={() => setMenuAnchor(null)}
        items={[
          {
            label: "사진 변경",
            Icon: ImageUp,
            onPress: () => {
              setMenuAnchor(null);
              void pickPhoto();
            },
          },
          {
            label: "사진 삭제",
            Icon: Trash2,
            onPress: () => {
              setMenuAnchor(null);
              confirmDelete();
            },
            destructive: true,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginBottom: Spacing.two,
  },
  pressed: {
    opacity: 0.85,
  },
  ring: {
    borderWidth: 3,
    borderColor: Palette.main[400],
    borderRadius: Radius.pill,
    overflow: "hidden",
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  badge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
    backgroundColor: Palette.main[400],
  },
});
