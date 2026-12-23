import { useEffect } from "react";

import { initializeKakaoSDK } from "@react-native-kakao/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StyleSheet, ToastAndroid } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { setOnSessionExpired } from "@/api/client";
import { queryClient } from "@/api/query-client";
import { DemoModeFloatingToggle } from "@/components/demo/demo-mode-floating-toggle";

SplashScreen.preventAutoHideAsync();

// 카카오 API(login 등)는 SDK 초기화가 끝난 뒤에만 동작한다. 앱 시작 시 한 번만 호출한다.
const KAKAO_NATIVE_APP_KEY = process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY;
if (KAKAO_NATIVE_APP_KEY) {
  initializeKakaoSDK(KAKAO_NATIVE_APP_KEY);
}

function handleSessionExpired() {
  // replace는 맨 위 화면만 바꾸므로, 쌓인 화면을 먼저 닫아야 뒤로가기로 돌아가지 않는다.
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace("/login");
  queryClient.clear();
  ToastAndroid.show(
    "로그인이 만료됐어요. 다시 로그인해주세요.",
    ToastAndroid.LONG,
  );
}

export default function RootLayout() {
  useEffect(() => {
    setOnSessionExpired(handleSessionExpired);
    return () => setOnSessionExpired(null);
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={DefaultTheme}>
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />

              <Stack.Screen
                name="onboarding"
                options={{ headerShown: false }}
              />

              <Stack.Screen name="(main)" options={{ headerShown: false }} />

              <Stack.Screen
                name="(auth)/login"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="(auth)/signup"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="(auth)/kakao-signup"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="(auth)/password-reset"
                options={{ title: "비밀번호 재설정" }}
              />

              <Stack.Screen
                name="review/[placeId]/result"
                options={{
                  headerShown: false,
                  presentation: "transparentModal",
                  animation: "fade",
                }}
              />
              <Stack.Screen
                name="review/[placeId]/receipt"
                options={{
                  headerTitleAlign: "center",
                  headerShadowVisible: false,
                }}
              />
              <Stack.Screen
                name="review/[placeId]/photo"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="review/[placeId]/form"
                options={{
                  headerTitleAlign: "center",
                  headerShadowVisible: false,
                }}
              />
              <Stack.Screen
                name="review/[placeId]/done"
                options={{ headerShown: false }}
              />

              <Stack.Screen
                name="store/[placeId]/index"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="store/[placeId]/reviews"
                options={{ title: "리뷰" }}
              />

              <Stack.Screen
                name="user/[userId]/index"
                options={{ title: "프로필" }}
              />

              <Stack.Screen
                name="recommend/keywords"
                options={{ title: "코스 추천받기" }}
              />
              <Stack.Screen
                name="recommend/result"
                options={{ headerShown: false }}
              />

              <Stack.Screen
                name="my/reviews"
                options={{ title: "내가 쓴 리뷰" }}
              />
              <Stack.Screen
                name="my/edit-profile"
                options={{ title: "프로필 편집" }}
              />
              <Stack.Screen name="my/friends" options={{ title: "친구" }} />
              <Stack.Screen
                name="my/add-friend"
                options={{ title: "친구 추가" }}
              />
              <Stack.Screen name="my/blocks" options={{ title: "차단 목록" }} />
              <Stack.Screen
                name="my/licenses"
                options={{ title: "오픈소스 라이선스" }}
              />
              <Stack.Screen
                name="my/stamp/[stampId]"
                options={{
                  headerShown: false,
                  presentation: "transparentModal",
                  animation: "fade",
                }}
              />
            </Stack>

            <DemoModeFloatingToggle />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
