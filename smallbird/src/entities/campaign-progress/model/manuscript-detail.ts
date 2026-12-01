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
}

export interface ManuscriptConversation {
  messages: ManuscriptMessage[];
  /** 가장 최근 원고 제출 메시지(원고 카드를 붙일 곳). 없으면 null. */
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
