import { useState } from "react";

import { TermsModal } from "@/components/ui/terms-modal";
import { PRIVACY_POLICY_PREVIOUS } from "@/constants/legal/privacy-policy-previous";
import {
  type PreviousVersion,
  TERMS,
  type TermContentCode,
} from "@/constants/legal/terms";
import { TERMS_OF_SERVICE_PREVIOUS } from "@/constants/legal/terms-of-service-previous";

const PREVIOUS_VERSIONS: Partial<Record<TermContentCode, PreviousVersion[]>> = {
  TERMS_OF_SERVICE: TERMS_OF_SERVICE_PREVIOUS,
  PRIVACY_POLICY: PRIVACY_POLICY_PREVIOUS,
};

/**
 * 약관·처리방침 전문 모달. 이용약관과 개인정보 처리방침은 하단 링크로 이전 버전을 오갈 수 있다
 * (이용약관 3조 5항, 처리방침 15조 ④).
 */
export function TermContentModal({
  code,
  onClose,
}: {
  code: TermContentCode | null;
  onClose: () => void;
}) {
  // null이면 현재 버전을 보여준다.
  const [previous, setPrevious] = useState<PreviousVersion | null>(null);

  const content = previous ?? (code && TERMS[code]);
  const previousVersions = (code && PREVIOUS_VERSIONS[code]) ?? [];

  const close = () => {
    setPrevious(null);
    onClose();
  };

  const footerLinks = previous
    ? [{ label: "현재 버전 보기", onPress: () => setPrevious(null) }]
    : previousVersions.map((version) => ({
        label: `이전 버전 보기 (${version.caption})`,
        onPress: () => setPrevious(version),
      }));

  return (
    <TermsModal
      visible={code !== null}
      title={content ? content.title : ""}
      body={content ? content.body : ""}
      footerLinks={footerLinks}
      onClose={close}
    />
  );
}
