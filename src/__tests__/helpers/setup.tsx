import { Alert, ToastAndroid } from "react-native";

import { queryClient } from "@/api/query-client";
import { clearSharedIdempotencyKey } from "@/hooks/use-idempotency-key";
import { useDemoMode } from "@/stores/demo-mode";
import { useMapArea } from "@/stores/map-area";
import { useReviewDraft } from "@/stores/review-draft";

import { resetServer } from "./server";
import { secureStorage } from "./storage";

jest.mock("expo-secure-store", () => {
  const { secureStorage: storage } =
    jest.requireActual<typeof import("./storage")>("./storage");
  return {
    getItemAsync: jest.fn(async (key: string) => storage.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      storage.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      storage.delete(key);
    }),
  };
});

jest.mock(
  "react-native/Libraries/Components/ToastAndroid/NativeToastAndroid",
  () => ({
    __esModule: true,
    default: { getConstants: () => ({}), show: jest.fn() },
  }),
);

jest.mock("@react-native-kakao/core", () => ({
  initializeKakaoSDK: jest.fn(),
}));
jest.mock("@react-native-kakao/user", () => ({
  login: jest.fn(),
  revokeScopes: jest.fn(),
}));

jest.mock("@mj-studio/react-native-naver-map", () => {
  const { View } = jest.requireActual("react-native");
  const Mock = (testID: string) =>
    function NaverMapMock({ children, ...props }: { children?: unknown }) {
      return (
        <View testID={testID} {...props}>
          {children}
        </View>
      );
    };
  return {
    NaverMapView: Mock("naver-map"),
    NaverMapMarkerOverlay: Mock("map-marker"),
    NaverMapPathOverlay: Mock("map-path"),
    NaverMapPolylineOverlay: Mock("map-path"),
  };
});

jest.mock("expo-camera", () => {
  const { useImperativeHandle } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    useCameraPermissions: () => [{ granted: true }, jest.fn()],
    CameraView: ({ ref }: { ref: unknown }) => {
      useImperativeHandle(ref, () => ({
        takePictureAsync: async () => ({ uri: "file:///camera.jpg" }),
      }));
      return <View testID="camera" />;
    },
  };
});

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: "file:///gallery.jpg" }],
  })),
}));

jest.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  ImageManipulator: {
    manipulate: jest.fn(() => ({
      resize: jest.fn(),
      release: jest.fn(),
      renderAsync: async () => ({
        width: 2000,
        height: 1000,
        release: jest.fn(),
        saveAsync: async () => ({ uri: "file:///resized.jpg" }),
      }),
    })),
  },
}));

// 리뷰 등록의 JSON 파트는 파일로 쓰므로, 무엇을 썼는지 테스트에서 읽을 수 있게 담아 둔다.
jest.mock("expo-file-system", () => {
  const { writtenFiles } =
    jest.requireActual<typeof import("./storage")>("./storage");
  return {
    Paths: { cache: "file:///cache" },
    File: class {
      uri: string;
      constructor(dir: string, name: string) {
        this.uri = `${dir}/${name}`;
      }
      create() {}
      write(content: string) {
        writtenFiles.set(this.uri, content);
      }
    },
  };
});

jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(async () => true),
}));

// expo-router/testing-library가 쓰는 reanimated 목이 worklets 네이티브 모듈을 찾지 않게 한다.
jest.mock("react-native-worklets", () =>
  jest.requireActual("react-native-worklets/lib/module/mock"),
);

// 테스트 환경에는 화면 좌표가 없어, 좌표를 재야 열리는 ⋯ 메뉴가 열리도록 값을 돌려준다.
jest
  .requireActual("@react-native/jest-preset/jest/MockNativeMethods")
  .default.measureInWindow.mockImplementation(
    (callback: (x: number, y: number, w: number, h: number) => void) =>
      callback(300, 100, 20, 20),
  );

const queryDefaults = queryClient.getDefaultOptions();

beforeEach(() => {
  jest.spyOn(console, "info").mockImplementation(() => {});
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.spyOn(ToastAndroid, "show").mockImplementation(() => {});
  // 재시도 횟수는 앱 설정 그대로 두고 대기 시간만 없앤다.
  // 캐시 정리 타이머(5분)가 남으면 Jest가 종료되지 않아 gcTime을 Infinity로 둔다.
  queryClient.setDefaultOptions({
    ...queryDefaults,
    queries: {
      ...queryDefaults.queries,
      retryDelay: 0,
      gcTime: Infinity,
    },
    mutations: { ...queryDefaults.mutations, gcTime: Infinity },
  });
  secureStorage.clear();
  resetServer();
  useReviewDraft.getState().reset();
  useDemoMode.setState({ isDemo: false });
  useMapArea.setState(useMapArea.getInitialState());
  clearSharedIdempotencyKey("review");
  clearSharedIdempotencyKey("course");
});

afterEach(() => {
  queryClient.clear();
  jest.useRealTimers();
});
