import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

import {
  DEFAULT_PASSPORT_COLORS,
  PASSPORT_COVERS,
  PASSPORT_PAGES,
  type PassportColors,
} from "@/constants/passport-colors";

// 저장 API가 없어 기기에만 둔다. 같은 기기의 다른 계정과 섞이지 않게 계정별로 저장한다.
const storageKey = (userId: string) => `walwang.passportColors.${userId}`;

function parseColors(raw: string | null): PassportColors {
  if (!raw) return DEFAULT_PASSPORT_COLORS;
  const saved = JSON.parse(raw) as PassportColors;
  return saved.cover in PASSPORT_COVERS && saved.page in PASSPORT_PAGES
    ? { cover: saved.cover, page: saved.page }
    : DEFAULT_PASSPORT_COLORS;
}

interface PassportColorsState {
  /** 아직 읽지 않은 계정은 값이 없다. */
  byUser: Record<string, PassportColors | undefined>;
  load: (userId: string) => Promise<void>;
  save: (userId: string, colors: PassportColors) => Promise<void>;
  remove: (userId: string) => Promise<void>;
}

export const usePassportColors = create<PassportColorsState>((set, get) => {
  const setColors = (userId: string, colors: PassportColors | undefined) =>
    set((state) => ({ byUser: { ...state.byUser, [userId]: colors } }));

  return {
    byUser: {},

    load: async (userId) => {
      if (get().byUser[userId]) return;
      let colors = DEFAULT_PASSPORT_COLORS;
      try {
        colors = parseColors(
          await SecureStore.getItemAsync(storageKey(userId)),
        );
      } catch (error) {
        console.warn("여권 색상을 읽지 못했습니다.", error);
      }
      setColors(userId, colors);
    },

    save: async (userId, colors) => {
      await SecureStore.setItemAsync(
        storageKey(userId),
        JSON.stringify(colors),
      );
      setColors(userId, colors);
    },

    remove: async (userId) => {
      setColors(userId, undefined);
      try {
        await SecureStore.deleteItemAsync(storageKey(userId));
      } catch (error) {
        console.warn("여권 색상을 지우지 못했습니다.", error);
      }
    },
  };
});
