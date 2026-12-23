import { useEffect, useMemo, useRef, useState } from "react";

import {
  NaverMapMarkerOverlay,
  NaverMapPolylineOverlay,
  NaverMapView,
  type NaverMapViewRef,
} from "@mj-studio/react-native-naver-map";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { Palette } from "@/constants/theme";
import type { Coordinate, CourseWaypoint, NearbyPlace } from "@/types/course";

/**
 * 코스 결과 지도(S-11) — 경로 폴리라인 + 순번 핀 + 인근 장소 핀.
 *
 * 순번 핀은 최대 4개뿐이라(지도 홈의 60핀 성능 이슈와 무관) 커스텀 뷰 마커로
 * 번호를 그린다. walkPath가 없으면(경로 API 실패) 지점 좌표를 직선으로 잇는다.
 * 인근 장소(nearby) 핀은 가운데에 별이 있는 핀 애셋을 쓴다(순번 핀은 번호 원형이라 구분됨).
 */
export type CourseMapProps = {
  waypoints: CourseWaypoint[];
  walkPath: Coordinate[] | null;
  onSelectWaypoint: (placeId: string) => void;
  nearby?: NearbyPlace[];
  onSelectNearby?: (place: NearbyPlace) => void;
  /** 펼친 하단 시트가 지도를 가리는 높이. */
  expandedSheetHeight: number;
  /** 접힌 시트의 높이. 펼친 상태면 null. */
  collapsedSheetHeight: number | null;
};

const PATH_COLOR = Palette.main[500];
const PATH_WIDTH = 5;
const MARKER_SIZE = 30;

// 인근 장소 핀 — 메인 지도(place-map) 핀과 색·크기가 같고 가운데만 별이다.
const NEARBY_PIN = require("@/assets/images/pin-star.png");

const NEARBY_PIN_TINT = Palette.main[500];
const NEARBY_PIN_WIDTH = 33;
const NEARBY_PIN_HEIGHT = 42;

// 좌표가 하나도 없을 때 카메라 폴백(서울 시청 근방). boundsCamera(빈 배열)의 NaN 크래시를 막는다.
const DEFAULT_CAMERA = { latitude: 37.5665, longitude: 126.978, zoom: 12 };

function boundsCamera(points: Coordinate[]) {
  if (points.length === 0) {
    return DEFAULT_CAMERA;
  }
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const latSpan = Math.max(...lats) - Math.min(...lats);
  const lngSpan = Math.max(...lngs) - Math.min(...lngs);
  const span = Math.max(latSpan, lngSpan, 0.005);
  // 대략적인 span→zoom 매핑(정밀 fit 대신 화면 개발용 근사).
  const zoom = Math.min(
    16,
    Math.max(12, Math.round(14.5 - Math.log2(span / 0.01))),
  );
  return {
    latitude: (Math.max(...lats) + Math.min(...lats)) / 2,
    longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2,
    zoom,
  };
}

// 핀이 가장자리에 걸리지 않게 경로 범위 바깥으로 두는 여유.
const FIT_MARGIN_RATIO = 0.2;
const FIT_MARGIN_MIN = 0.002;

function fitRegion(points: Coordinate[]) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const south = Math.min(...lats);
  const west = Math.min(...lngs);
  const latSpan = Math.max(...lats) - south;
  const lngSpan = Math.max(...lngs) - west;
  const latMargin = Math.max(latSpan * FIT_MARGIN_RATIO, FIT_MARGIN_MIN);
  const lngMargin = Math.max(lngSpan * FIT_MARGIN_RATIO, FIT_MARGIN_MIN);
  return {
    latitude: south - latMargin,
    longitude: west - lngMargin,
    latitudeDelta: latSpan + latMargin * 2,
    longitudeDelta: lngSpan + lngMargin * 2,
  };
}

export default function CourseMap({
  waypoints,
  walkPath,
  onSelectWaypoint,
  nearby = [],
  onSelectNearby,
  expandedSheetHeight,
  collapsedSheetHeight,
}: CourseMapProps) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<NaverMapViewRef>(null);
  const [ready, setReady] = useState(false);

  const pathCoords = useMemo<Coordinate[]>(
    () =>
      walkPath ??
      waypoints.map((w) => ({ latitude: w.latitude, longitude: w.longitude })),
    [walkPath, waypoints],
  );

  // 시트에 가리지 않는 영역(mapPadding 안쪽)에 코스 전체가 들어오게 맞춘다.
  // 초기 카메라는 mapPadding을 반영하지 않아 지도가 준비된 뒤에 옮긴다.
  // 시트를 접고 펼 때는 지도를 움직이지 않으려고 collapsedSheetHeight를 넣지 않는다.
  useEffect(() => {
    if (!ready || pathCoords.length === 0) {
      return;
    }
    mapRef.current?.animateRegionTo({
      ...fitRegion([...pathCoords, ...waypoints]),
      duration: 300,
    });
  }, [ready, pathCoords, waypoints, expandedSheetHeight, insets.top]);

  // 출발 위치(isStart)는 순번에서 빼고, 실제 가게만 1부터 번호를 매긴다.
  let stepCounter = 0;
  const markers = waypoints.map((waypoint) => ({
    waypoint,
    stepNumber: waypoint.isStart ? null : ++stepCounter,
  }));

  return (
    <NaverMapView
      ref={mapRef}
      onInitialized={() => setReady(true)}
      style={styles.map}
      initialCamera={boundsCamera(pathCoords)}
      isShowLocationButton={false}
      // 좌하단 네이버 로고가 시트에 가리지 않고 시트 바로 위에 붙게 한다(SDK 약관상 로고 미가림 필수).
      mapPadding={{
        top: insets.top,
        bottom: collapsedSheetHeight ?? expandedSheetHeight,
      }}
    >
      {nearby.map((place, index) => (
        <NaverMapMarkerOverlay
          key={`nearby-${index}`}
          latitude={place.latitude}
          longitude={place.longitude}
          image={NEARBY_PIN}
          tintColor={NEARBY_PIN_TINT}
          width={NEARBY_PIN_WIDTH}
          height={NEARBY_PIN_HEIGHT}
          anchor={{ x: 0.5, y: 1 }}
          onTap={onSelectNearby ? () => onSelectNearby(place) : undefined}
        />
      ))}

      {pathCoords.length > 1 ? (
        <NaverMapPolylineOverlay
          coords={pathCoords}
          color={PATH_COLOR}
          width={PATH_WIDTH}
        />
      ) : null}

      {markers.map(({ waypoint, stepNumber }, index) => (
        <NaverMapMarkerOverlay
          key={`${waypoint.placeId}-${index}`}
          latitude={waypoint.latitude}
          longitude={waypoint.longitude}
          anchor={{ x: 0.5, y: 0.5 }}
          width={MARKER_SIZE}
          height={MARKER_SIZE}
          // 출발 위치는 상세가 없어 탭을 무시한다.
          onTap={
            waypoint.isStart
              ? undefined
              : () => onSelectWaypoint(waypoint.placeId)
          }
        >
          <View
            key={`waypoint-${index}`}
            collapsable={false}
            style={styles.marker}
          >
            {waypoint.isStart ? (
              <View style={styles.startDot} />
            ) : (
              <ThemedText type="subtitle04" color={Palette.white}>
                {stepNumber}
              </ThemedText>
            )}
          </View>
        </NaverMapMarkerOverlay>
      ))}
    </NaverMapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  marker: {
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    borderRadius: MARKER_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.main[500],
    borderWidth: 2,
    borderColor: Palette.white,
  },
  startDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.white,
  },
});
