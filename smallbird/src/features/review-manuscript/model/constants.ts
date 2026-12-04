import type { ManuscriptStatus } from "@/entities/campaign-progress";

/** TAB·MO "컨펌 현황 / 크리에이터 리스트" 탭 쿼리. */
export const TAB_QUERY = "tab";

/** 원고컨펌 부가서비스 결제 화면(`?addon=1`). */
export const ADDON_QUERY = "addon";

// 목록 API `status` 쿼리 값. 화면 상태마다 서버 코드 하나를 보내면 서버가 EDITING+PROCEEDING,
// APPROVAL+COMPLETE를 묶어 거름(B-33).
export const STATUS_QUERY: Record<ManuscriptStatus, string> = {
  NOT_SUBMITTED: "NONE",
  UNREVIEWED: "CHECK",
  EDITING: "EDITING",
  APPROVED: "APPROVAL",
};

/** PC 표 로딩 뼈대의 칸 폭. */
export const TABLE_SKELETON_COLUMNS = [
  "w-40",
  "w-6",
  "w-32",
  "w-32",
  "w-14",
  "w-9",
];
