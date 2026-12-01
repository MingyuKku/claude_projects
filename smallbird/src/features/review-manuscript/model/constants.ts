import type { ManuscriptStatus } from "@/entities/campaign-progress";

/** TAB·MO "컨펌 현황 / 크리에이터 리스트" 탭 쿼리. */
export const TAB_QUERY = "tab";

/** 원고컨펌 부가서비스 결제 화면(`?addon=1`). */
export const ADDON_QUERY = "addon";

// ponytail: 목록 API `status` 쿼리 값의 형식이 Swagger에 없어(스펙 §5, 백엔드 확인 중) 화면 상태마다 대표 서버 코드 하나를 보냄.
// 서버가 4종 묶음 값을 받거나 "수정 중"이 PROCEEDING까지 포함하는지 답이 오면 여기만 고침.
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
