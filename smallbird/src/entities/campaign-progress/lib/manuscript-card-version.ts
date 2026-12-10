/**
 * 원고 카드 메시지의 내려받기 버전. 크리에이터 제출(MANUSCRIPT_SUBMIT)은 원본, 광고주 직권 수정 완료
 * (REVISION_REQUEST, ref = 광고주 수정본)는 수정본(사용자 2026-12-09). 원고 카드가 아니면 null.
 */
export function toManuscriptCardVersion(messageType: string | null) {
  if (messageType === "MANUSCRIPT_SUBMIT") return "ORIGINAL";
  if (messageType === "REVISION_REQUEST") return "CLIENT_EDIT";
  return null;
}
