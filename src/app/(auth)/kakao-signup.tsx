import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import { TermContentModal } from "@/components/legal/term-content-modal";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TextField } from "@/components/ui/text-field";
import type { TermContentCode } from "@/constants/legal/terms";
import { MaxContentWidth, Palette, Radius, Spacing } from "@/constants/theme";
import { useCheckNicknameMutation } from "@/hooks/user/use-check-nickname-mutation";
import { useKakaoSignUpMutation } from "@/hooks/user/use-kakao-signup-mutation";
import { nicknameSchema } from "@/utils/validation";

const AGREEMENTS = [
  { code: "TERMS_OF_SERVICE", label: "(필수) 이용약관 동의", more: true },
  { code: "PRIVACY", label: "(필수) 개인정보 수집·이용 동의", more: true },
  { code: "AGE_14", label: "(필수) 만 14세 이상입니다", more: false },
] as const;

type AgreementCode = (typeof AGREEMENTS)[number]["code"];

const kakaoSignupSchema = z.object({
  nickname: nicknameSchema,
});

type KakaoSignupForm = z.infer<typeof kakaoSignupSchema>;

const LOGO = require("@/assets/images/logo.png");

export default function KakaoSignupScreen() {
  const router = useRouter();

  // 로그인 화면에서 router.push의 params로 넘긴 signupToken을 꺼냄
  const { signupToken } = useLocalSearchParams<{ signupToken: string }>();

  const [agreements, setAgreements] = useState<Record<AgreementCode, boolean>>({
    TERMS_OF_SERVICE: false,
    PRIVACY: false,
    AGE_14: false,
  });

  // 전문 보기 모달에 띄울 약관 코드(없으면 닫힘).
  const [termModal, setTermModal] = useState<TermContentCode | null>(null);

  // "사용 가능"을 확인한 닉네임. 입력을 바꾸면 현재 값과 달라져 재확인이 필요해진다.
  const [checkedNickname, setCheckedNickname] = useState<string | null>(null);

  const checkNicknameMutation = useCheckNicknameMutation();
  const kakaoSignupMutation = useKakaoSignUpMutation();

  const {
    control,
    handleSubmit,
    trigger,
    setError,
    clearErrors,
    getValues,
    formState: { errors, isValid },
  } = useForm<KakaoSignupForm>({
    resolver: zodResolver(kakaoSignupSchema),
    defaultValues: {
      nickname: "",
    },
    mode: "onTouched",
  });

  const nicknameValue = useWatch({ control, name: "nickname" }).trim();
  const nicknameChecked =
    checkedNickname !== null && checkedNickname === nicknameValue;

  const handleCheckNickname = async () => {
    if (!(await trigger("nickname"))) {
      return;
    }
    try {
      const available = await checkNicknameMutation.mutateAsync(nicknameValue);
      // 응답을 기다리는 동안 닉네임을 바꿨으면 이전 닉네임의 결과이므로 무시한다.
      if (getValues("nickname").trim() !== nicknameValue) return;
      if (available) {
        clearErrors("nickname");
        setCheckedNickname(nicknameValue);
      } else {
        setError("nickname", { message: "이미 사용 중인 닉네임이에요." });
        setCheckedNickname(null);
      }
    } catch (error) {
      Alert.alert("확인 실패", toUserMessage(error));
    }
  };

  const allAgreed = Object.values(agreements).every(Boolean);

  // 가입 → 토큰 저장(훅 안에서) → 지도. 닉네임 선점은 409, signupToken 10분 만료는 403
  const onSubmit = handleSubmit(async (values) => {
    try {
      await kakaoSignupMutation.mutateAsync({
        signupToken,
        nickname: values.nickname,
        agreements: AGREEMENTS.map((item) => ({
          termCode: item.code,
          agreed: agreements[item.code],
        })),
      });
      ToastAndroid.show("회원가입이 완료됐어요!", ToastAndroid.SHORT);
      router.dismissAll();
      router.replace("/map");
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 409) {
        // 409는 이미 가입된 카카오 계정·해지된 계정일 때도 온다. 서버가 코드를 따로 주지 않아 문구로 구분한다.
        if (!error.message.includes("닉네임")) {
          Alert.alert("가입할 수 없어요", error.message, [
            { text: "확인", onPress: () => router.back() },
          ]);
          return;
        }
        setCheckedNickname(null);
        // 가입 요청 중에 닉네임을 바꿨으면 새 닉네임에 오류를 표시하지 않는다.
        if (getValues("nickname").trim() === values.nickname.trim()) {
          setError("nickname", { message: "이미 사용 중인 닉네임이에요." });
        }
        return;
      }
      if (error instanceof ApiHttpError && error.status === 403) {
        Alert.alert(
          "가입 시간이 지났어요.",
          "카카오 로그인을 다시 진행해 주세요.",
          [{ text: "확인", onPress: () => router.back() }],
        );
        return;
      }
      Alert.alert("회원가입 실패", toUserMessage(error));
    }
  });

  const canSubmit = isValid && allAgreed && nicknameChecked;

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
              <ThemedText type="head03">카카오로 가입하기</ThemedText>
            </View>

            <View style={styles.form}>
              <Controller
                control={control}
                name="nickname"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View>
                    <TextField
                      label="닉네임"
                      focusColor={Palette.main[500]}
                      placeholder="2~10자"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.nickname?.message}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      rightAccessory={
                        <Button
                          label="중복 확인"
                          variant="main"
                          onPress={handleCheckNickname}
                          loading={checkNicknameMutation.isPending}
                          disabled={nicknameChecked}
                          size="small"
                          style={styles.checkButton}
                        />
                      }
                    />
                    {nicknameChecked && !errors.nickname ? (
                      <ThemedText
                        type="label06"
                        color={Palette.success[300]}
                        style={styles.successText}
                      >
                        사용 가능한 닉네임이에요.
                      </ThemedText>
                    ) : null}
                  </View>
                )}
              />
            </View>

            <View style={styles.agreements}>
              {AGREEMENTS.map((item) => (
                <View key={item.code} style={styles.agreementRow}>
                  <Checkbox
                    label={item.label}
                    checked={agreements[item.code]}
                    onChange={(next) =>
                      setAgreements((prev) => ({ ...prev, [item.code]: next }))
                    }
                    style={styles.agreementCheckbox}
                  />
                  {item.more ? (
                    <Pressable
                      onPress={() => setTermModal(item.code as TermContentCode)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.label} 전문 보기`}
                    >
                      <ThemedText type="label05" color={Palette.gray[500]}>
                        상세보기 ›
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>

            <View style={styles.notice}>
              <ThemedText type="label03" color={Palette.gray[700]}>
                이미 이메일로 가입한 계정이 있나요?
              </ThemedText>
              <ThemedText type="label06" color={Palette.gray[500]}>
                기존에 가입한 이메일로 로그인한 뒤, 마이페이지에서 카카오 계정을
                연동해 주세요.
              </ThemedText>
            </View>
            <Button
              label="가입하기"
              onPress={onSubmit}
              loading={kakaoSignupMutation.isPending}
              disabled={!canSubmit}
            />

            <View style={styles.loginRow}>
              <ThemedText type="label04" color={Palette.gray[500]}>
                이미 계정이 있으신가요?
              </ThemedText>
              <Pressable
                onPress={() => router.back()}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="로그인 화면으로 돌아가기"
              >
                <ThemedText
                  type="label03"
                  color={Palette.main[500]}
                  style={styles.loginLink}
                >
                  로그인
                </ThemedText>
              </Pressable>
            </View>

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
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: Spacing.four,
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
  form: {
    gap: Spacing.three,
  },
  checkButton: {
    minHeight: 0,
    borderRadius: 10, // medium(12)과 small(6) 사이값 — 입력란 옆 작은 버튼만
    minWidth: 70,
    paddingVertical: 6,
    paddingHorizontal: Spacing.two,
  },
  successText: {
    marginTop: Spacing.one,
  },
  agreements: {
    gap: Spacing.three,
  },
  agreementRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  agreementCheckbox: {
    flex: 1,
  },
  policyLink: {
    alignSelf: "center",
  },
  policyLinkText: {
    textDecorationLine: "underline",
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.two,
  },
  loginLink: {
    textDecorationLine: "underline",
  },
  notice: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    backgroundColor: "rgba(255, 154, 134, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 154, 134, 0.40)",
  },
});
