import type { ReactElement } from "react";

import type {
  InfiniteData,
  UseInfiniteQueryResult,
} from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RowButton } from "@/components/friend/row-button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { Palette, Spacing } from "@/constants/theme";
import type { SliceResponse } from "@/types/profile";

export function PagedList<T>({
  query,
  keyExtractor,
  renderItem,
  errorMessage,
  emptyIcon,
  emptyTitle,
  emptySubtitle,
}: {
  query: UseInfiniteQueryResult<InfiniteData<SliceResponse<T>>>;
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  errorMessage: string;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptySubtitle?: string;
}) {
  const insets = useSafeAreaInsets();

  if (query.isLoading) {
    return <LoadingView />;
  }
  if (!query.data) {
    return (
      <ErrorState message={errorMessage} onRetry={() => query.refetch()} />
    );
  }

  const items = query.data.pages.flatMap((page) => page.items);

  return (
    <FlatList
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => renderItem(item)}
      ItemSeparatorComponent={Separator}
      contentContainerStyle={[
        items.length === 0 && styles.empty,
        { paddingBottom: insets.bottom + Spacing.four },
      ]}
      showsVerticalScrollIndicator={false}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (
          query.hasNextPage &&
          !query.isFetching &&
          !query.isFetchNextPageError
        ) {
          void query.fetchNextPage();
        }
      }}
      ListEmptyComponent={
        <EmptyState
          Icon={emptyIcon}
          title={emptyTitle}
          subtitle={emptySubtitle}
        />
      }
      ListFooterComponent={
        query.isFetchingNextPage ? (
          <ActivityIndicator
            color={Palette.main[500]}
            style={styles.footerLoader}
          />
        ) : query.isFetchNextPageError ? (
          <View style={styles.footerRetry}>
            <RowButton
              label="다시 시도"
              variant="secondary"
              onPress={() => void query.fetchNextPage()}
              disabled={query.isFetching}
            />
          </View>
        ) : null
      }
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  empty: {
    flexGrow: 1,
  },
  separator: {
    height: 1,
    marginHorizontal: Spacing.four,
    backgroundColor: Palette.border.disabled,
  },
  footerLoader: {
    paddingVertical: Spacing.four,
  },
  footerRetry: {
    alignItems: "center",
    paddingVertical: Spacing.four,
  },
});
