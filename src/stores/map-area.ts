import type { Region } from "@mj-studio/react-native-naver-map";
import { create } from "zustand";

// 서버 허용 최대 반경(m). 넘으면 400이다.
const MAX_RADIUS = 5000;
const RADIUS_STEP = 500;
// 중심을 약 200m 격자에 맞춰, 조금 움직였을 때는 같은 조회로 본다.
const CENTER_STEP = 0.002;
// 격자에 맞추며 중심이 밀린 만큼 반경에 더할 여유(m).
const CENTER_MARGIN = 160;
const METERS_PER_DEGREE = 111320;

export interface MapCenter {
  lat: number;
  lng: number;
}

interface MapAreaState {
  /** 마지막 지도 중심. 핀 조회와 가게 검색(거리순)이 함께 쓴다. 기본값은 서울숲. */
  center: MapCenter;
  radius: number;
  /** 지도 이동이 끝났을 때 보이는 범위로 조회 범위를 갱신한다. */
  setVisibleArea: (center: MapCenter, region: Region) => void;
}

function snap(value: number) {
  return Number((Math.round(value / CENTER_STEP) * CENTER_STEP).toFixed(3));
}

// 화면 모서리까지 덮는 반경.
function toRadius(lat: number, region: Region) {
  const halfHeight = (region.latitudeDelta / 2) * METERS_PER_DEGREE;
  const halfWidth =
    (region.longitudeDelta / 2) *
    METERS_PER_DEGREE *
    Math.cos((lat * Math.PI) / 180);
  const distance = Math.hypot(halfHeight, halfWidth) + CENTER_MARGIN;
  return Math.min(MAX_RADIUS, Math.ceil(distance / RADIUS_STEP) * RADIUS_STEP);
}

export const useMapArea = create<MapAreaState>((set) => ({
  center: { lat: 37.548668, lng: 127.046869 },
  radius: 1500,

  setVisibleArea: ({ lat, lng }, region) =>
    set((state) => {
      const center = { lat: snap(lat), lng: snap(lng) };
      const radius = toRadius(lat, region);
      const isSame =
        center.lat === state.center.lat &&
        center.lng === state.center.lng &&
        radius === state.radius;
      return isSame ? state : { center, radius };
    }),
}));
