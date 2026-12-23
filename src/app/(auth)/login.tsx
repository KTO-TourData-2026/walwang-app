import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from "zod";

import { ApiHttpError, toUserMessage } from "@/api/http-error";
import { KakaoLoginButton } from "@/components/auth/kakao-login-button";
import { TermContentModal } from "@/components/legal/term-content-modal";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { TermContentCode } from "@/constants/legal/terms";
import { MaxContentWidth, Palette, Radius, Spacing } from "@/constants/theme";
import { useKakaoLoginMutation } from "@/hooks/user/use-kakao-login-mutation";
import { useLoginMutation } from "@/hooks/user/use-login-mutation";
import { isKakaoCancelled, kakaoErrorMessage } from "@/utils/kakao";
import { emailSchema } from "@/utils/validation";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "비밀번호를 입력해주세요."),
});

type LoginForm = z.infer<typeof loginSchema>;

const LOGO = require("@/assets/images/logo.png");

export default function LoginScreen() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const loginMutation = useLoginMutation();
  const kakaoLoginMutation = useKakaoLoginMutation();
  const [termModal, setTermModal] = useState<TermContentCode | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  // 로그인 성공 시 토큰이 저장되고 지도로 이동. 자격증명 오류(401)는 인라인, 그 외는 Alert(입력값 유지).
  const onSubmit = handleSubmit(async (values) => {
    // 키보드 엔터는 버튼 disabled를 거치지 않으므로, 진행 중인 로그인이 있으면 여기서 막는다.
    if (loginMutation.isPending || kakaoLoginMutation.isPending) return;
    setSubmitError(null);
    try {
      await loginMutation.mutateAsync(values);
      ToastAndroid.show("로그인됐어요!", ToastAndroid.SHORT);
      router.replace("/map");
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 401) {
        setSubmitError("이메일 또는 비밀번호가 올바르지 않아요.");
        return;
      }
      Alert.alert("로그인 실패", toUserMessage(error));
    }
  });

  const onKakaoLogin = async () => {
    setSubmitError(null);
    try {
      const result = await kakaoLoginMutation.mutateAsync();
      if (result.result === "LOGIN") {
        ToastAndroid.show("로그인됐어요!", ToastAndroid.SHORT);
        router.replace("/map");
        return;
      }
      router.push({
        pathname: "/kakao-signup",
        params: { signupToken: result.signupToken },
      });
    } catch (error) {
      if (isKakaoCancelled(error)) return;
      // 409는 해지된 계정일 때도 온다. 서버가 코드를 따로 주지 않아 문구로 구분한다.
      if (
        error instanceof ApiHttpError &&
        error.status === 409 &&
        error.message.includes("이메일로 가입된")
      ) {
        Alert.alert(
          "이미 가입된 이메일이에요",
          "기존에 가입한 이메일로 로그인한 뒤, 마이페이지에서 카카오 계정을 연동해 주세요.",
        );
        return;
      }
      Alert.alert("카카오 로그인 실패", kakaoErrorMessage(error));
    }
  };

  return (
    <KeyboardAvoidingView style={styles.keyboardAvoider} behavior="padding">
      {/* 키보드가 올라오면 그 높이만큼 아래 여백을 줘서 입력란이 키보드에 가리지 않게 한다. 화면 최상단에 둬야 높이 계산이 맞다. */}
      <SafeAreaView style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* 입력란·버튼 밖의 빈 곳을 탭하면 키보드를 내린다. */}
          <Pressable
            style={styles.content}
            onPress={Keyboard.dismiss}
            accessible={false}
          >
            <View style={styles.header}>
              <Image source={LOGO} style={styles.logo} contentFit="cover" />
              <ThemedText type="head03">로그인</ThemedText>
            </View>

            <View style={styles.formBlock}>
              <View style={styles.form}>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextField
                      label="이메일"
                      focusColor={Palette.main[500]}
                      placeholder="name@email.com"
                      value={value}
                      onChangeText={(text) => {
                        onChange(text);
                        setSubmitError(null);
                      }}
                      onBlur={onBlur}
                      error={errors.email?.message}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      keyboardType="email-address"
                      returnKeyType="done"
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextField
                      label="비밀번호"
                      focusColor={Palette.main[500]}
                      placeholder="비밀번호를 입력해주세요"
                      value={value}
                      onChangeText={(text) => {
                        onChange(text);
                        setSubmitError(null);
                      }}
                      onBlur={onBlur}
                      error={errors.password?.message}
                      secureToggle
                      autoCapitalize="none"
                      autoComplete="current-password"
                      returnKeyType="done"
                      onSubmitEditing={onSubmit}
                    />
                  )}
                />
              </View>

              {submitError ? (
                <ThemedText type="label05" color={Palette.error[300]}>
                  {submitError}
                </ThemedText>
              ) : null}
            </View>

            <Button
              label="로그인"
              onPress={onSubmit}
              loading={loginMutation.isPending}
              disabled={kakaoLoginMutation.isPending}
            />

            <View style={styles.passwordResetRow}>
              <ThemedText type="label04" color={Palette.gray[500]}>
                비밀번호를 잊으셨나요?
              </ThemedText>
              <Pressable
                onPress={() => router.push("/password-reset")}
                hitSlop={8}
                accessibilityRole="button"
              >
                <ThemedText
                  type="label03"
                  color={Palette.gray[500]}
                  style={styles.passwordResetLink}
                >
                  비밀번호 찾기
                </ThemedText>
              </Pressable>
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <ThemedText type="label04" color={Palette.gray[500]}>
                또는
              </ThemedText>
              <View style={styles.dividerLine} />
            </View>

            <KakaoLoginButton
              onPress={onKakaoLogin}
              loading={kakaoLoginMutation.isPending}
              disabled={loginMutation.isPending}
            />

            <Pressable
              onPress={() => setTermModal("PRIVACY_POLICY")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="개인정보 처리방침 보기"
              style={styles.policyLink}
            >
              <ThemedText
                type="subtitle05"
                color={Palette.gray[500]}
                style={styles.policyLinkText}
              >
                개인정보 처리방침
              </ThemedText>
            </Pressable>
          </Pressable>
        </ScrollView>

        <TermContentModal code={termModal} onClose={() => setTermModal(null)} />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: Spacing.four,
    padding: Spacing.four,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
  header: {
    alignItems: "center",
    gap: Spacing.three,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: Radius.large,
  },
  // 로그인 실패 문구를 입력창 바로 아래에 붙이기 위해 폼과 함께 묶는다.
  formBlock: {
    gap: Spacing.two,
  },
  form: {
    gap: Spacing.three,
  },
  passwordResetRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.two,
  },
  passwordResetLink: {
    textDecorationLine: "underline",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Palette.border.default,
  },
  policyLink: {
    alignSelf: "center",
  },
  policyLinkText: {
    textDecorationLine: "underline",
  },
});
