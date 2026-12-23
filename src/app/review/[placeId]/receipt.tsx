import { useState } from "react";

import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { hasStatus } from "@/api/http-error";
import { CameraCapture } from "@/components/review/camera-capture";
import { ReceiptDemoTutorial } from "@/components/review/receipt-demo-tutorial";
import {
  ReceiptFailureModal,
  type ReceiptFailure,
} from "@/components/review/receipt-failure-modal";
import { ReceiptVerified } from "@/components/review/receipt-verified";
import { ThemedText } from "@/components/themed-text";
import { Palette, Spacing } from "@/constants/theme";
import { useVerifyReceiptMutation } from "@/hooks/review/use-verify-receipt-mutation";
import { useStoreDetailQuery } from "@/hooks/store/use-store-detail-query";
import { useDemoMode } from "@/stores/demo-mode";
import { useReviewDraft } from "@/stores/review-draft";
import type { ReceiptVerifyResponse } from "@/types/review";
import { showErrorToast } from "@/utils/error-toast";

const SAMPLE_RECEIPT_URI = "https://picsum.photos/seed/walwang-receipt/600/900";

/** S-06 영수증 OCR 인증. `POST /reviews/receipt-verify`가 상호명 유사도로 판정한다. */
export default function ReceiptScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const router = useRouter();

  const isDemo = useDemoMode((state) => state.isDemo);
  // 등록 중 토큰이 만료되면 입력 화면이 인증을 초기화하고 이 화면으로 돌려보낸다.
  const receiptVerified = useReviewDraft((state) => state.receipt.verified);
  const setReceipt = useReviewDraft((state) => state.setReceipt);
  const resetReceipt = useReviewDraft((state) => state.resetReceipt);
  const verifyMutation = useVerifyReceiptMutation();

  const [verified, setVerified] = useState(false);
  const [failure, setFailure] = useState<ReceiptFailure | null>(null);
  const [mismatchName, setMismatchName] = useState<string | null>(null);

  const storeQuery = useStoreDetailQuery(placeId);
  const placeName = storeQuery.data?.name ?? "이 가게";

  const applyResult = (result: ReceiptVerifyResponse, imageUri: string) => {
    if (result.verified && result.receiptToken) {
      setReceipt({
        verified: true,
        imageUri,
        matchedName: result.matchedName,
        token: result.receiptToken,
      });
      setVerified(true);
      return;
    }

    resetReceipt();
    if (result.reason === "ALREADY_USED") {
      setFailure("used");
    } else if (result.reason === "NAME_MISMATCH" || result.matchedName) {
      setMismatchName(result.matchedName);
      setFailure("mismatch");
    } else {
      setFailure("unreadable");
    }
  };

  const capture = (imageUri: string) => {
    if (verifyMutation.isPending) {
      return;
    }
    verifyMutation.mutate(
      { storeId: placeId, imageUri },
      {
        onSuccess: (result) => applyResult(result, imageUri),
        onError: (error) => {
          if (hasStatus(error, 422)) {
            resetReceipt();
            setFailure("unreadable");
            return;
          }
          showErrorToast(error, "영수증을 인증하지 못했어요.", {
            429: "영수증 인증을 너무 많이 시도했어요. 잠시 후 다시 시도해주세요.",
          });
        },
      },
    );
  };

  // 데모: OCR(receipt-verify) 없이 상호명 인식을 임의 통과시킨다(§6-2). 토큰 없이도
  // POST /reviews?demo=true로 등록되므로 draft.receipt.verified만 세워 폼 선행조건을 통과시킨다.
  const passDemo = () => {
    setReceipt({
      verified: true,
      imageUri: null,
      matchedName: null,
      token: null,
    });
    setVerified(true);
  };

  const goPhoto = () =>
    router.push({ pathname: "/review/[placeId]/photo", params: { placeId } });

  const reselectStore = () => {
    router.dismissAll();
    router.navigate("/map");
  };

  if (verified && receiptVerified) {
    return (
      <ReceiptVerified
        placeName={placeName}
        backLabel={isDemo ? "뒤로" : "다시 촬영"}
        onBack={() => setVerified(false)}
        onNext={goPhoto}
      />
    );
  }

  // 데모: 카메라/OCR 대신 튜토리얼 안내를 띄우고, 상호명 인식을 임의 통과시킨다(§6-2).
  if (isDemo) {
    return (
      <ReceiptDemoTutorial
        placeName={placeName}
        onBack={() => router.back()}
        onPass={passDemo}
      />
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <CameraCapture
        title="영수증 사진 촬영"
        hint="상호명이 잘 나오도록 촬영해주세요."
        fallbackUri={SAMPLE_RECEIPT_URI}
        onCapture={capture}
        onBack={() => router.back()}
        overlay={
          verifyMutation.isPending ? (
            <View style={styles.verifyingRow}>
              <ActivityIndicator color={Palette.white} />
              <ThemedText type="label04" color={Palette.white}>
                영수증을 확인하고 있어요…
              </ThemedText>
            </View>
          ) : null
        }
      />

      <ReceiptFailureModal
        failure={failure}
        mismatchName={mismatchName}
        onClose={() => setFailure(null)}
        onReselectStore={reselectStore}
      />
    </>
  );
}

const styles = StyleSheet.create({
  verifyingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
  },
});
