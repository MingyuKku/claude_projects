import type { ProposalStatus } from "./proposal";

/** 대화 한 줄. 삭제된 메시지는 트랜스포머가 뺌. */
export interface ProposalMessage {
  key: string;
  messageIdx: number | null;
  body: string;
  /** 광고주(나)가 보낸 메시지. */
  isMine: boolean;
  /** ISO. 서버가 못 읽으면 null. */
  writtenAt: string | null;
  attachment: {
    attachmentIdx: number;
    fileName: string | null;
    fileSize: number | null;
    fileType: string | null;
  } | null;
  /** 원고 제출 메시지일 때만 있음. */
  manuscript: {
    manuscriptMapId: number;
    title: string | null;
    /** 내려받는 버전: 제출은 ORIGINAL, 광고주 직권 수정 완료는 CLIENT_EDIT. */
    version: string;
  } | null;
  /** 제안 카드 메시지(제안·재제안·수락·거절)일 때만 있음. */
  proposal: ProposalRound | null;
}

/** 지금 라운드의 제안 카드. */
export interface ProposalOffer {
  campaignName: string;
  campaignType: string | null;
  status: ProposalStatus | null;
  round: number;
  amount: number;
  /** 공구형 캠페인만 값이 있음. */
  groupBuyFeeRate: number | null;
  uploadScheduleStart: string | null;
  uploadScheduleEnd: string | null;
  /** 남은 재제안 횟수. 모르면 null(막지 않음). */
  remainingRenegotiations: number | null;
}

/** 지난 라운드까지 포함한 제안 카드 한 장(B-25). */
export interface ProposalRound {
  round: number;
  /** 크리에이터가 보낸 라운드(재협상 요청). */
  isFromCreator: boolean;
  amount: number;
  groupBuyFeeRate: number | null;
  uploadScheduleStart: string | null;
  uploadScheduleEnd: string | null;
  /** 서버 결과 코드(PROPOSED·ACCEPTED·REJECTED·SUPERSEDED·EXPIRED). */
  action: string;
  sentAt: string | null;
  /** 카드 메시지 종류(PROPOSAL_INITIAL·RENEGOTIATE·ACCEPTED·REJECTED). 라운드 목록에서 만든 카드는 null. */
  messageType: string | null;
}

export interface ProposalConversation {
  messages: ProposalMessage[];
  offer: ProposalOffer | null;
  /** 비어 있으면(예전 응답) 지금 라운드 카드만. */
  rounds: ProposalRound[];
}

/** 오른쪽 크리에이터 정보 패널. */
export interface ProposalInfo {
  creator: {
    platformIdx: number;
    handle: string;
    nickname: string | null;
    profileImageUrl: string | null;
    platformUrl: string | null;
  };
  campaign: {
    name: string;
    type: string | null;
    /** 서버 표시 문구(코드를 모를 때 그대로 보임). */
    progressStatus: string | null;
    /** 진행 상태 코드(번역용). 모르면 null. */
    progressStatusCode: string | null;
    imageUrl: string | null;
    startDate: string | null;
    endDate: string | null;
    code: string | null;
  };
  offer: {
    initialAmount: number;
    currentAmount: number;
    uploadScheduleStart: string | null;
    uploadScheduleEnd: string | null;
  };
  memo: string;
}
