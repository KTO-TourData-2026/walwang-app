import { FlatList, StyleSheet, View } from "react-native";

import { PlaceListItem } from "@/components/place/place-list-item";
import { ThemedText } from "@/components/themed-text";
import { ErrorState } from "@/components/ui/error-state";
import { Palette, Spacing } from "@/constants/theme";
import type { StoreSearchStatus } from "@/hooks/store/use-store-search-query";
import type { Place } from "@/types/place";

// 한 항목 대략 높이(패딩 32 + 이름 19 + gap 4 + 메타 17). 3개까지만 보이고 넘치면 스크롤.
const ITEM_HEIGHT = 72;
const VISIBLE_COUNT = 3;
const LIST_MAX_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;

export type SearchResultListProps = {
  results: Place[];
  status: StoreSearchStatus;
  errorMessage: string;
  onRetry: () => void;
  onSelectPlace: (place: Place) => void;
};

export function SearchResultList({
  results,
  status,
  errorMessage,
  onRetry,
  onSelectPlace,
}: SearchResultListProps) {
  if (status === "error") {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={onRetry}
        style={styles.error}
      />
    );
  }

  if (results.length === 0) {
    return (
      <View style={styles.empty}>
        <ThemedText type="label04" color={Palette.gray[400]}>
          {status === "searching" ? "검색 중…" : "검색 결과가 없어요"}
        </ThemedText>
      </View>
    );
  }

  return (
    <FlatList
      data={results}
      keyExtractor={(place) => place.id}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => (
        <PlaceListItem place={item} onPress={onSelectPlace} />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      style={styles.list}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    maxHeight: LIST_MAX_HEIGHT,
    backgroundColor: Palette.background.base,
  },
  content: {
    paddingBottom: Spacing.two,
  },
  separator: {
    height: 1,
    marginHorizontal: Spacing.four,
    backgroundColor: Palette.border.disabled,
  },
  error: {
    flex: 0,
    backgroundColor: Palette.background.base,
  },
  empty: {
    alignItems: "center",
    paddingVertical: Spacing.four,
    backgroundColor: Palette.background.base,
  },
});
