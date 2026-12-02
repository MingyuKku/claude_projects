/** 서버 원고 상태 6종(B-9). */
export const MANUSCRIPT_CHECK_STATUSES = [
  "NONE",
  "CHECK",
  "PROCEEDING",
  "EDITING",
  "APPROVAL",
  "COMPLETE",
] as const;
export type ManuscriptCheckStatus = (typeof MANUSCRIPT_CHECK_STATUSES)[number];

/** 화면 상태 4종(명세·시안): 미제출 · 미검수 · 수정 중 · 승인 완료. */
export const MANUSCRIPT_STATUSES = [
  "NOT_SUBMITTED",
  "UNREVIEWED",
  "EDITING",
  "APPROVED",
] as const;
export type ManuscriptStatus = (typeof MANUSCRIPT_STATUSES)[number];

const STATUS_BY_CHECK: Record<ManuscriptCheckStatus, ManuscriptStatus> = {
  NONE: "NOT_SUBMITTED",
  CHECK: "UNREVIEWED",
  PROCEEDING: "EDITING",
  EDITING: "EDITING",
  APPROVAL: "APPROVED",
  COMPLETE: "APPROVED",
};

export function isManuscriptStatus(value: string): value is ManuscriptStatus {
  return (MANUSCRIPT_STATUSES as readonly string[]).includes(value);
}

/** 서버 상태를 화면 4종으로 묶음. 모르는 값은 null(서버 값 그대로 보임). */
export function toManuscriptStatus(check: string): ManuscriptStatus | null {
  return (MANUSCRIPT_CHECK_STATUSES as readonly string[]).includes(check)
    ? STATUS_BY_CHECK[check as ManuscriptCheckStatus]
    : null;
}

/** 목록 한 줄(PICK형은 크리에이터당 회차 1개라 그 회차를 그대로 한 줄로 보임). */
export interface ManuscriptRow {
  userIdx: number;
  proposalIdx: number | null;
  handle: string;
  nickname: string | null;
  profileImageUrl: string | null;
  /** 서버 플랫폼 이름(형식 미정이라 그대로 둠). */
  platform: string | null;
  /** 원고 조회·승인 등 상세 API 키. 아직 원고가 전달되지 않았으면 null. */
  manuscriptMapId: number | null;
  status: ManuscriptStatus | null;
  rawStatus: string;
  postingExpectDate: string | null;
  /** 마지막 제출 시각(없으면 null). */
  submittedAt: string | null;
  hasUnread: boolean;
}

export interface ManuscriptCounts {
  selected: number;
  inProgress: number;
  approved: number;
}

export interface ManuscriptList {
  counts: ManuscriptCounts;
  rows: ManuscriptRow[];
  hasMore: boolean;
  /** 원고컨펌 부가서비스 신청 여부. false면 미신청 화면. */
  isAddOnApplied: boolean;
  needsAttention: boolean;
}
