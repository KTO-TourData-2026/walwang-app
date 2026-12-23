import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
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
import { z } from "zod";

import { ApiHttpError, toUserMessage } from "@/api/http-error";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { ScreenHeader } from "@/components/ui/screen-header";
import { TextField } from "@/components/ui/text-field";
import { MaxContentWidth, Palette, Spacing } from "@/constants/theme";
import { useResetPasswordMutation } from "@/hooks/user/use-reset-password-mutation";
import { useSendPasswordResetCodeMutation } from "@/hooks/user/use-send-password-reset-code-mutation";
import { emailSchema, passwordSchema } from "@/utils/validation";

const CODE_LENGTH = 6;

const passwordResetSchema = z
  .object({
    email: emailSchema,
    code: z.string().regex(/^\d{6}$/, "6자리 숫자 코드를 입력해주세요."),
    newPassword: passwordSchema,
    newPasswordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해주세요."),
  })
  .refine((values) => values.newPassword === values.newPasswordConfirm, {
    path: ["newPasswordConfirm"],
    message: "비밀번호가 일치하지 않아요.",
  });

type PasswordResetForm = z.infer<typeof passwordResetSchema>;

export default function PasswordResetScreen() {
  const router = useRouter();

  // 코드를 요청한 이메일. 입력을 바꾸면 현재 값과 달라져 코드를 다시 요청해야 한다.
  const [codeSentEmail, setCodeSentEmail] = useState<string | null>(null);

  const sendCodeMutation = useSendPasswordResetCodeMutation();
  const resetPasswordMutation = useResetPasswordMutation();

  const {
    control,
    handleSubmit,
    trigger,
    setError,
    clearErrors,
    resetField,
    formState: { errors, isValid },
  } = useForm<PasswordResetForm>({
    resolver: zodResolver(passwordResetSchema),
    defaultValues: {
      email: "",
      code: "",
      newPassword: "",
      newPasswordConfirm: "",
    },
    mode: "onTouched",
  });

  const emailValue = useWatch({ control, name: "email" }).trim();
  const codeSent = codeSentEmail !== null && codeSentEmail === emailValue;

  const handleSendCode = async () => {
    if (sendCodeMutation.isPending || resetPasswordMutation.isPending) return;
    if (!(await trigger("email"))) return;
    try {
      await sendCodeMutation.mutateAsync(emailValue);
      clearErrors("email");
      resetField("code");
      setCodeSentEmail(emailValue);
    } catch (error) {
      if (
        error instanceof ApiHttpError &&
        (error.status === 400 || error.status === 429)
      ) {
        setError("email", { message: error.message });
        return;
      }
      Alert.alert("코드 요청 실패", toUserMessage(error));
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    // 키보드 완료 버튼은 disabled를 거치지 않으므로 여기서도 막는다.
    if (!codeSent || resetPasswordMutation.isPending) return;
    try {
      await resetPasswordMutation.mutateAsync({
        email: values.email,
        code: values.code,
        newPassword: values.newPassword,
      });
      Keyboard.dismiss();
      router.back();
      // 키보드가 닫히고 로그인 화면으로 바뀐 뒤에 토스트를 띄운다.
      setTimeout(() => {
        ToastAndroid.show(
          "비밀번호 변경에 성공했어요!\n다시 로그인해 주세요.",
          ToastAndroid.LONG,
        );
      }, 500);
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 400) {
        setError("code", {
          message:
            "코드가 올바르지 않거나 만료됐어요. 다시 확인하거나 재전송해주세요.",
        });
        return;
      }
      Alert.alert("비밀번호 재설정 실패", toUserMessage(error));
    }
  });

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={styles.content}
          onPress={Keyboard.dismiss}
          accessible={false}
        >
          <ThemedText type="label05" color={Palette.gray[500]}>
            이메일로 가입한 계정만 비밀번호를 재설정할 수 있어요. 카카오로
            가입했다면 카카오 로그인을 이용해주세요.
          </ThemedText>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <View>
                <TextField
                  label="이메일"
                  focusColor={Palette.main[500]}
                  placeholder="name@email.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={codeSent ? undefined : handleSendCode}
                  rightAccessory={
                    <Button
                      label={codeSent ? "재전송" : "코드 받기"}
                      variant="main"
                      onPress={handleSendCode}
                      loading={sendCodeMutation.isPending}
                      disabled={resetPasswordMutation.isPending}
                      size="small"
                      style={styles.sendButton}
                    />
                  }
                />
                {codeSent && !errors.email ? (
                  // 가입되지 않은 이메일에도 같은 문구를 보여줘 가입 여부가 드러나지 않게 한다.
                  <ThemedText
                    type="label06"
                    color={Palette.gray[500]}
                    style={styles.helperText}
                  >
                    해당 이메일로 재설정 코드를 보냈어요. 코드는 10분 동안
                    유효해요. 메일이 안 오면 1분 뒤 재전송해주세요.
                  </ThemedText>
                ) : null}
              </View>
            )}
          />

          {codeSent ? (
            <>
              <Controller
                control={control}
                name="code"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="재설정 코드"
                    focusColor={Palette.main[500]}
                    placeholder="메일로 받은 6자리 숫자"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.code?.message}
                    autoFocus
                    keyboardType="number-pad"
                    maxLength={CODE_LENGTH}
                    autoComplete="one-time-code"
                    returnKeyType="done"
                  />
                )}
              />

              <Controller
                control={control}
                name="newPassword"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="새 비밀번호"
                    focusColor={Palette.main[500]}
                    placeholder="8~64자"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.newPassword?.message}
                    secureToggle
                    autoCapitalize="none"
                    autoComplete="new-password"
                    returnKeyType="done"
                  />
                )}
              />

              <Controller
                control={control}
                name="newPasswordConfirm"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label="새 비밀번호 확인"
                    focusColor={Palette.main[500]}
                    placeholder="새 비밀번호 확인"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.newPasswordConfirm?.message}
                    secureToggle
                    autoCapitalize="none"
                    autoComplete="new-password"
                    returnKeyType="done"
                    onSubmitEditing={onSubmit}
                  />
                )}
              />

              <Button
                label="비밀번호 변경"
                onPress={onSubmit}
                loading={resetPasswordMutation.isPending}
                disabled={!isValid || sendCodeMutation.isPending}
                style={styles.submit}
              />
            </>
          ) : null}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flexGrow: 1,
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
  sendButton: {
    minHeight: 0,
    minWidth: 70,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: Spacing.two,
  },
  helperText: {
    marginTop: Spacing.one,
  },
  submit: {
    marginTop: Spacing.two,
  },
});
