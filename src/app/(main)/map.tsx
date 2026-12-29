import { useMemo, useRef, useState } from "react";

import type { NaverMapViewRef } from "@mj-studio/react-native-naver-map";
import { useRouter } from "expo-router";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { toUserMessage } from "@/api/http-error";
import PlaceMap, { DEFAULT_ZOOM } from "@/components/map/place-map";
import { RecommendFab } from "@/components/map/recommend-fab";
import { SearchResultList } from "@/components/map/search-result-list";
import {
  SizeFilterDropdown,
  filterPlacesBySize,
  type SizeFilter,
} from "@/components/map/size-filter-dropdown";
import { ThemedText } from "@/components/themed-text";
import { SearchBar } from "@/components/ui/search-bar";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useStoreSearchQuery } from "@/hooks/store/use-store-search-query";
import { useStoresQuery } from "@/hooks/store/use-stores-query";
import { useMapArea } from "@/stores/map-area";
import type { Place } from "@/types/place";

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<NaverMapViewRef>(null);

  const [query, setQuery] = useState("");
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>("all");

  const isSearching = query.trim().length > 0;

  const center = useMapArea((state) => state.center);
  const radius = useMapArea((state) => state.radius);
  const storesQuery = useStoresQuery({ ...center, radius });
  const search = useStoreSearchQuery(query);

  // 크기 필터는 클라에서 건다(서버 size 미사용) — 필터 규칙은 filterPlacesBySize 한 곳.
  const pins = useMemo(
    () => filterPlacesBySize(storesQuery.data ?? [], sizeFilter),
    [storesQuery.data, sizeFilter],
  );

  const selectPlace = (place: Place) => {
    Keyboard.dismiss();
    router.push({
      pathname: "/store/[placeId]",
      params: { placeId: place.id },
    });
  };

  const closeSearch = () => {
    setQuery("");
    Keyboard.dismiss();
  };

  const selectResult = (place: Place) => {
    // 좌표가 없는 가게는 0,0으로 매핑된다.
    if (place.latitude !== 0 && place.longitude !== 0) {
      mapRef.current?.animateCameraTo({
        latitude: place.latitude,
        longitude: place.longitude,
        zoom: DEFAULT_ZOOM,
        duration: 0,
      });
    }
    closeSearch();
    selectPlace(place);
  };

  return (
    <View style={styles.root}>
      <PlaceMap ref={mapRef} places={pins} onSelectPlace={selectPlace} />

      <View style={styles.overlay} pointerEvents="box-none">
        <View
          style={[
            styles.topBlock,
            { paddingTop: insets.top + Spacing.two },
            isSearching && styles.topBlockSearching,
          ]}
        >
          <View style={styles.controls} pointerEvents="box-none">
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="가게명으로 검색"
              autoCorrect={false}
            />
            {!isSearching ? (
              <SizeFilterDropdown value={sizeFilter} onChange={setSizeFilter} />
            ) : null}
            {!isSearching && storesQuery.isError ? (
              <Pressable
                onPress={() => storesQuery.refetch()}
                accessibilityRole="button"
                style={styles.pinError}
              >
                <ThemedText type="label04" color={Palette.gray[600]}>
                  장소를 불러오지 못했어요
                </ThemedText>
                <ThemedText type="subtitle04" color={Palette.main[500]}>
                  다시 시도
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          {isSearching ? (
            <View style={styles.searchArea}>
              <SearchResultList
                results={search.results}
                status={search.status}
                errorMessage={toUserMessage(search.error)}
                onRetry={() => search.refetch()}
                onSelectPlace={selectResult}
              />
              <View style={styles.grabber} />
            </View>
          ) : null}
        </View>

        {isSearching ? (
          <Pressable style={styles.backdrop} onPress={closeSearch} />
        ) : (
          <View style={styles.fabWrap} pointerEvents="box-none">
            <RecommendFab onPress={() => router.push("/recommend/keywords")} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topBlock: {
    paddingBottom: Spacing.two,
  },
  searchArea: {
    marginTop: 12,
    gap: Spacing.two,
  },
  grabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Palette.border.default,
  },
  topBlockSearching: {
    backgroundColor: Palette.background.base,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border.disabled,
    borderBottomLeftRadius: Radius.medium,
    borderBottomRightRadius: Radius.medium,
  },
  controls: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  pinError: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.border.default,
    backgroundColor: Palette.white,
  },
  backdrop: {
    flex: 1,
  },
  fabWrap: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "flex-end",
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
});
