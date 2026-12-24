import { useState } from "react";

import { Check, X } from "lucide-react-native";
import { Modal, Pressable, StyleSheet, ToastAndroid, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import {
  PASSPORT_COVERS,
  PASSPORT_PAGES,
  type PassportColors,
  type PassportCoverId,
  type PassportPageId,
} from "@/constants/passport-colors";
import { Palette, Radius, Spacing } from "@/constants/theme";

import { PassportBook, WINDOWS } from "./passport-book";

const PREVIEW_WIDTH = 250;
const PREVIEW_HEIGHT = (PREVIEW_WIDTH * WINDOWS.full.h) / WINDOWS.full.w;

const COVER_OPTIONS = (Object.keys(PASSPORT_COVERS) as PassportCoverId[]).map(
  (id) => ({
    id,
    label: PASSPORT_COVERS[id].label,
    color: PASSPORT_COVERS[id].top,
  }),
);
const PAGE_OPTIONS = (Object.keys(PASSPORT_PAGES) as PassportPageId[]).map(
  (id) => ({
    id,
    label: PASSPORT_PAGES[id].label,
    color: PASSPORT_PAGES[id].middle,
  }),
);

export function PassportColorModal({
  visible,
  colors,
  onSave,
  onClose,
}: {
  visible: boolean;
  colors: PassportColors;
  onSave: (colors: PassportColors) => Promise<void>;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />
        {/* 닫으면 고르던 색을 버리도록 열려 있을 때만 그린다. */}
        {visible ? (
          <ColorForm colors={colors} onSave={onSave} onClose={onClose} />
        ) : null}
      </View>
    </Modal>
  );
}

function ColorForm({
  colors,
  onSave,
  onClose,
}: {
  colors: PassportColors;
  onSave: (colors: PassportColors) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(colors);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } catch {
      ToastAndroid.show("색상을 저장하지 못했어요.", ToastAndroid.SHORT);
      setSaving(false);
    }
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.header}>
        <ThemedText type="subtitle02" color={Palette.gray[700]}>
          여권 색상
        </ThemedText>
        <Pressable
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="닫기"
        >
          <X size={22} color={Palette.gray[500]} />
        </Pressable>
      </View>

      <View style={styles.preview}>
        <PassportBook
          width={PREVIEW_WIDTH}
          height={PREVIEW_HEIGHT}
          side="full"
          colors={draft}
        />
      </View>

      <SwatchRow
        title="표지"
        options={COVER_OPTIONS}
        selected={draft.cover}
        checkColor={Palette.white}
        onSelect={(cover) => setDraft((prev) => ({ ...prev, cover }))}
      />
      <SwatchRow
        title="속지"
        options={PAGE_OPTIONS}
        selected={draft.page}
        checkColor={Palette.gray[700]}
        onSelect={(page) => setDraft((prev) => ({ ...prev, page }))}
      />

      <Button label="저장" variant="main" onPress={save} loading={saving} />
    </View>
  );
}

function SwatchRow<T extends string>({
  title,
  options,
  selected,
  checkColor,
  onSelect,
}: {
  title: string;
  options: { id: T; label: string; color: string }[];
  selected: T;
  checkColor: string;
  onSelect: (id: T) => void;
}) {
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle04" color={Palette.gray[600]}>
        {title}
      </ThemedText>
      <View style={styles.swatches}>
        {options.map((option) => {
          const isSelected = option.id === selected;
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.id)}
              accessibilityRole="radio"
              accessibilityLabel={`${title} ${option.label}`}
              accessibilityState={{ checked: isSelected }}
              style={styles.swatchItem}
            >
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: option.color },
                  isSelected && styles.swatchSelected,
                ]}
              >
                {isSelected ? <Check size={18} color={checkColor} /> : null}
              </View>
              <ThemedText type="label06" color={Palette.gray[500]}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: Spacing.four,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  sheet: {
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.large,
    backgroundColor: Palette.background.base,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  preview: {
    alignItems: "center",
  },
  section: {
    gap: Spacing.two,
  },
  swatches: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  swatchItem: {
    alignItems: "center",
    gap: Spacing.one,
  },
  swatch: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.border.default,
  },
  swatchSelected: {
    borderWidth: 2,
    borderColor: Palette.main[500],
  },
});
