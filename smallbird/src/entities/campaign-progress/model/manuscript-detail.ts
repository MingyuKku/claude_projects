import type { ProposalRound } from "./proposal-detail";

export interface ManuscriptMessage {
  /** 실시간 구간 메시지는 null(키는 화면이 순번으로 만듦). */
  messageIdx: number | null;
  body: string;
  writeTime: string | null;
  isMine: boolean;
  senderName: string;
  attachment: {
    attachmentIdx: number;
    fileName: string;
    fileSize: number | null;
    fileType: string | null;
  } | null;
  /** 원고 제출 메시지면 그 회차(카드). */
  submission: ManuscriptSubmission | null;
  /** 제안 카드 메시지면 그 라운드. */
  proposal: ProposalRound | null;
}

/** 대화 속 원고 제출 카드 한 장. */
export interface ManuscriptSubmission {
  manuscriptMapId: number;
  /** 그 회차의 지금 상태(서버 코드). CHECK면 아직 결정 전. */
  status: string;
  title: string | null;
  /** 이 카드가 내려받는 버전: 크리에이터 제출은 원본(ORIGINAL), 광고주 직권 수정 완료는 수정본(CLIENT_EDIT). */
  version: string;
}

export interface ManuscriptConversation {
  messages: ManuscriptMessage[];
  /** 메시지에 회차 정보가 없는 예전 대화에서 원고 카드를 붙일 곳(가장 최근 제출). 없으면 null. */
  submitMessageIdx: number | null;
  isApproved: boolean;
  isEditing: boolean;
}

/** 포스트잇(자주 쓰는 메시지). 계정 전체 공용. */
export interface Postit {
  memoId: number;
  title: string;
  memo: string;
}
