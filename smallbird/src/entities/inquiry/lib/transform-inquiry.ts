import { campaignCardSchema, withdrawalCardSchema } from "../model/schema";
import { REALTIME_END_NOTICES } from "./consultation-write";

import type {
  BigbirdInquiryListItem,
  BigbirdInquiryStatus,
  BigbirdInquiryViewModel,
  BuyerInquiry,
  BuyerInquiryDetail,
  BuyerInquiryDetailViewModel,
  BuyerInquiryViewModel,
  BuyerProductViewModel,
  CampaignCard,
  InquiryCampaign,
  InquiryCampaignDetail,
  InquiryCampaignDetailViewModel,
  InquiryManuscriptCard,
  InquiryProposalCard,
  InquiryCampaignViewModel,
  InquiryMessage,
  InquiryMessageKind,
  InquiryMessageViewModel,
  InquiryThread,
  PurchaserQuestionInfo,
  QnaDetailList,
  QnaItemViewModel,
  RealtimeConsultation,
  WithdrawalCardViewModel,
} from "../model/schema";

// ponytail: 시간대 없는 `yyyy-MM-ddTHH:mm:ss`를 브라우저 지역 시간으로 읽음(KST 가정).
// 서버 시간대가 확인되면 여기서만 고침.
function toDate(value: string): Date {
  return new Date(value.replace(" ", "T"));
}

// 운영 측 인사말 auto 메시지에 `</br>`가 들어 있음(stage 실데이터). HTML로 렌더하지 않으므로 줄바꿈으로 바꿈.
const BR_TAG = /<\/?br\s*\/?>/gi;
// v2는 메시지를 보낼 때 URL·이메일을 `<a class="autoLink" href=...>원문</a>`으로 감싸 저장함
// (v2 `BigbirdChatModal.vue:1048-1055`). 태그 안의 글자가 사용자가 입력한 원문이라 태그만 벗김.
const ANCHOR_TAG = /<a\b[^>]*>([\s\S]*?)<\/a>/gi;

/** 기존 데이터에 섞인 `<br>`·`<a>` HTML을 화면에 그대로 쓸 수 있는 텍스트로 바꿈. */
function toPlainBody(value: string): string {
  return value.replace(BR_TAG, "\n").replace(ANCHOR_TAG, "$1");
}

function parseCampaignCard(
  message: Pick<InquiryMessage, "auto" | "body">,
): CampaignCard | null {
  if (!message.auto || !message.body.startsWith("{")) return null;
  try {
    const parsed = campaignCardSchema.safeParse(JSON.parse(message.body));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const WITHDRAWAL_STATUS = {
  PENDING: "requested",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

function parseWithdrawalCard(
  message: Pick<InquiryMessage, "body">,
): WithdrawalCardViewModel | null {
  if (!message.body.startsWith("{")) return null;
  try {
    const parsed = withdrawalCardSchema.safeParse(JSON.parse(message.body));
    if (!parsed.success) return null;
    const card = parsed.data;
    return {
      status: WITHDRAWAL_STATUS[card.status],
      amount: card.amount,
      applicantName: card.requesterName || undefined,
      applicantId: card.requesterHandle,
      bankName: card.bankName,
      accountNumber: card.accountNumber,
      accountHolder: card.accountHolder,
      requestedAt: toDate(card.requestedAt),
      rejectReason: card.rejectReason || undefined,
    };
  } catch {
    return null;
  }
}

// Figma 상세 정보(6766:48186)는 "브랜드 상품명"으로 씁니다(v2의 "[브랜드]상품명" 아님). 브랜드가 비면 상품명만 씁니다.
function toProductName(brandName: string, productName: string) {
  return [brandName, productName].filter(Boolean).join(" ");
}

// 문서는 image 경로로 올라가 서버가 fileType을 image로 줄 수 있어 파일 이름으로 먼저 가림.
const DOCUMENT_EXTENSION = /\.(pdf|txt|docx?|xlsx?|pptx?)$/i;
// 크리에이터 문의는 타임라인의 fileType이 비어 오므로(stage 2026-11-03) 파일 이름 확장자로도 가림.
const IMAGE_EXTENSION = /\.(jpe?g|png|gif|bmp|webp)$/i;
const VIDEO_EXTENSION = /\.(mp4|avi|mov|wmv|flv|mpe?g)$/i;

function toKind(
  message: Pick<
    InquiryMessage,
    "auto" | "body" | "attachmentIdx" | "fileType"
  > & {
    fileName?: string | null;
  },
  campaign: CampaignCard | null,
): InquiryMessageKind {
  if (campaign) return "campaignCard";
  // 상담 종료 안내는 자동 메시지지만 대화에 구분선으로 보여 줌(사용자 결정 2026-10-29·11-04). 나머지 자동 안내는 숨김.
  if (message.auto)
    return REALTIME_END_NOTICES.includes(message.body.trim())
      ? "notice"
      : "system";
  if (message.attachmentIdx === null) return "text";
  if (DOCUMENT_EXTENSION.test(message.fileName ?? "")) return "file";
  if (message.fileType?.startsWith("image")) return "image";
  if (message.fileType?.startsWith("video")) return "video";
  if (IMAGE_EXTENSION.test(message.fileName ?? "")) return "image";
  if (VIDEO_EXTENSION.test(message.fileName ?? "")) return "video";
  return "file";
}

/**
 * `fallback`은 서버 값이 null일 때 쓰는 값. 실시간 구간 메시지는 `messageIdx`가 없어 음수 id(수정·삭제 불가 표시)를,
 * 시각 파싱에 실패한 메시지는 앞 메시지의 시각을 씀.
 */
export function transformInquiryMessageToViewModel(
  message: InquiryMessage,
  fallback: { id: number; createdAt: Date } = { id: -1, createdAt: new Date() },
  /** 서버의 `isUserMessage` 대신 쓸 발신 판단. 크리에이터 문의처럼 서버 값이 Swagger와 반대인 대화에 씀. */
  isFromMe: (message: InquiryMessage) => boolean = (m) => m.isUserMessage,
): InquiryMessageViewModel {
  // 삭제된 메시지는 서버가 첨부 정보를 비워 주지만, 삭제 여부(deleteTime)를 먼저 보고 첨부·카드를 확실히 숨김.
  const isDeleted = message.deleteTime !== null;
  const campaign = isDeleted ? null : parseCampaignCard(message);
  const withdrawal = isDeleted ? null : parseWithdrawalCard(message);
  const manuscript = isDeleted ? null : parseManuscriptCard(message);
  const proposal = isDeleted
    ? null
    : parseProposalCard(message, isFromMe(message));
  const kind = withdrawal ? "withdrawalCard" : toKind(message, campaign);
  // 원고·제안 카드는 서버가 자동 메시지로 남겨도 숨기지 않음.
  const shownKind = manuscript || proposal ? "text" : kind;
  return {
    id: message.messageIdx ?? fallback.id,
    // 캠페인 카드는 v2 호환으로 광고주가 보낸 auto 메시지(isUserMessage: false)로 저장됨. 내가 보낸 카드로 그림.
    // 출금 요청 카드는 요청 중에는 내 쪽, 승인·거절 뒤에는 빅버드 쪽에 그림(시안).
    isMine: withdrawal
      ? withdrawal.status === "requested"
      : isFromMe(message) || campaign !== null,
    kind: isDeleted ? "text" : shownKind,
    body: toPlainBody(message.body),
    createdAt: message.writeTime
      ? toDate(message.writeTime)
      : fallback.createdAt,
    isDeleted,
    isRead: message.readTime !== null,
    isEdited: message.modifyTime !== null,
    senderId: message.identifier || null,
    campaign,
    withdrawal,
    manuscript,
    proposal,
    attachment:
      isDeleted || message.attachmentIdx === null
        ? null
        : {
            attachmentIdx: message.attachmentIdx,
            fileName: message.fileName,
            fileSize: message.fileSize,
            fileType: message.fileType,
          },
  };
}

// 원고 카드 메시지 종류 → 내려받는 버전: 크리에이터 제출은 원본, 광고주 직권 수정 완료(ref = 광고주 수정본)는 수정본.
const MANUSCRIPT_CARD_VERSIONS: Record<string, string> = {
  MANUSCRIPT_SUBMIT: "ORIGINAL",
  REVISION_REQUEST: "CLIENT_EDIT",
};
const PROPOSAL_OFFER = "PROPOSAL_OFFER";

function parseManuscriptCard(
  message: InquiryMessage,
): InquiryManuscriptCard | null {
  const version = MANUSCRIPT_CARD_VERSIONS[message.messageType ?? ""];
  if (!version || message.refId == null) return null;
  return {
    manuscriptMapId: message.refId,
    title: message.manuscriptTitle ?? null,
    version,
  };
}

const RESULT_TYPES = new Set(["PROPOSAL_ACCEPTED", "PROPOSAL_REJECTED"]);

/** `isMine`은 말풍선과 같은 기준의 보낸 쪽(수락·거절 카드 위치). */
function parseProposalCard(
  message: InquiryMessage,
  isMine: boolean,
): InquiryProposalCard | null {
  if (message.refType !== PROPOSAL_OFFER || message.proposalRound == null)
    return null;
  return {
    round: message.proposalRound,
    // 수락·거절 카드는 보낸 쪽에, 제안·재제안 카드는 제안한 쪽에 놓음.
    isFromCreator: RESULT_TYPES.has(message.messageType ?? "")
      ? !isMine
      : message.proposalProposedBy === "INFLUENCER",
    amount: message.proposalAmount ?? 0,
    groupBuyFeeRate: message.proposalGroupBuyFeeRate ?? null,
    uploadScheduleStart: message.proposalUploadScheduleStart ?? null,
    uploadScheduleEnd: message.proposalUploadScheduleEnd ?? null,
    action: message.proposalAction ?? "",
    sentAt: message.writeTime,
    messageType: message.messageType ?? null,
  };
}

/** 메시지 목록을 뷰모델로 바꿈. 시각이 null인 메시지는 앞 메시지(없으면 뒤 메시지) 시각을 이어 씀. */
export function transformInquiryMessagesToViewModels(
  messages: InquiryMessage[],
  isFromMe?: (message: InquiryMessage) => boolean,
): InquiryMessageViewModel[] {
  const firstTime = messages.find((message) => message.writeTime)?.writeTime;
  let previousAt = firstTime ? toDate(firstTime) : new Date();
  return messages.map((message, index) => {
    const viewModel = transformInquiryMessageToViewModel(
      message,
      { id: -(index + 1), createdAt: previousAt },
      isFromMe,
    );
    previousAt = viewModel.createdAt;
    return viewModel;
  });
}

// 실시간 상담에서 같은 종료 안내가 여러 번 쌓인 이력이 있어, 연속된 동일 auto 메시지는 하나만 둠.
function dropRepeatedAutoMessages<
  T extends Pick<InquiryMessage, "auto" | "body">,
>(messages: T[]) {
  return messages.filter((message, index) => {
    const previous = messages[index - 1];
    return !(message.auto && previous?.auto && previous.body === message.body);
  });
}

/** Firestore 상담 문서의 메시지를 기존 대화 UI의 뷰모델로 바꿈. */
export function transformRealtimeConsultationMessages(
  consultation: RealtimeConsultation,
): InquiryMessageViewModel[] {
  return dropRepeatedAutoMessages(consultation.messages).map(
    (message, index) => {
      const campaign = parseCampaignCard(message);
      return {
        id: index,
        // 캠페인 카드는 v2 호환으로 광고주가 보낸 auto 메시지(isUserMessage: false)로 저장됨.
        // 화면에서는 내가 보낸 카드로 그림.
        isMine: message.isUserMessage || campaign !== null,
        kind: toKind(
          { ...message, fileType: message.fileType ?? null },
          campaign,
        ),
        body: toPlainBody(message.body),
        createdAt: toDate(message.created),
        isDeleted: false,
        isRead: false,
        isEdited: false,
        senderId: message.identifier || null,
        campaign,
        attachment:
          message.attachmentIdx === null
            ? null
            : {
                attachmentIdx: message.attachmentIdx,
                fileName: message.fileName ?? null,
                fileSize: null,
                fileType: message.fileType ?? null,
              },
      };
    },
  );
}

// 서버가 새 상태를 추가해도 목록이 사라지지 않게 모르는 값은 unknown으로 두고 서버 값을 그대로 보임.
const THREAD_STATUS = new Map<string, BigbirdInquiryStatus>([
  ["WAITING", "waiting"],
  ["REQUESTED", "requested"],
  ["IN_PROGRESS", "consulting"],
  ["ANSWERED", "done"],
]);

export function transformInquiryThreadToViewModel(
  thread: InquiryThread,
): BigbirdInquiryViewModel {
  const messages = thread.messages ?? [];
  return {
    threadIdx: thread.threadIdx,
    sequence: thread.sequence,
    campaignIdx: thread.campaignIdx,
    isRealtime: !thread.boardType,
    isFinished: thread.finishTime !== null,
    status: THREAD_STATUS.get(thread.status) ?? "unknown",
    statusCode: thread.status,
    realtimePhase: null,
    createdAt: toDate(thread.created),
    messages: transformInquiryMessagesToViewModels(
      dropRepeatedAutoMessages(messages),
    ),
  };
}

/** 상세 API의 대화 전문. 목록의 스레드와 같은 방식으로 반복 자동 메시지를 걸러 냄. */
export function transformBigbirdInquiryDetailMessages(
  messages: InquiryMessage[] | null,
) {
  return transformInquiryMessagesToViewModels(
    dropRepeatedAutoMessages(messages ?? []),
  );
}

/** 목록 항목은 메시지가 없어 대화는 비워 둠. 대화는 상세·타임라인 API로 받음. */
export function transformBigbirdInquiryListItemToViewModel(
  item: BigbirdInquiryListItem,
): BigbirdInquiryViewModel {
  return {
    threadIdx: item.threadIdx,
    sequence: item.sequence ?? 0,
    campaignIdx: item.campaignIdx,
    brandName: item.brandName,
    productName: item.productName,
    // 서버 필드(`isWithdrawalInquiry`·`withdrawalInquiry`) 중 있는 값을 쓰고, 둘 다 없으면 출금 문의에만 채워지던 title로 판정함.
    // 출금 스레드는 캠페인이 없는 기타 문의라 캠페인 문의의 title은 보지 않음.
    isWithdrawalInquiry:
      item.isWithdrawalInquiry ??
      item.withdrawalInquiry ??
      (item.campaignIdx === null && Boolean(item.title?.trim())),
    isRealtime: item.boardType === false,
    isFinished: item.finishTime !== null,
    status: THREAD_STATUS.get(item.status) ?? "unknown",
    statusCode: item.status,
    realtimePhase: null,
    createdAt: toDate(item.created),
    messages: [],
  };
}

export function transformInquiryCampaignToViewModel(
  campaign: InquiryCampaign,
): InquiryCampaignViewModel {
  return {
    campaignIdx: campaign.campaignIdx,
    typeName: campaign.campaignServiceName ?? null,
    campaignCode: campaign.campaignCode,
    brandName: campaign.brandName,
    // 상품명 null은 빈 문자열로 둬서 소비처의 `trim() ||` 대체 처리를 그대로 탐.
    productName: campaign.productName ?? "",
    name: toProductName(campaign.brandName, campaign.productName ?? ""),
    imageUrl: campaign.mainImageUrl,
    period: toCampaignPeriod(
      campaign.progressStartDate,
      campaign.progressEndDate,
    ),
  };
}

/**
 * 방금 등록한 문의를 서버 목록 응답이 오기 전에 대화 화면에 먼저 보여 주기 위한 임시 뷰모델.
 * 목록 조회가 수 초 걸려도 이동 직후 대화가 보이게 하며, 재조회가 끝나면 서버 값으로 교체됨.
 * 메시지 id는 서버 값과 겹치지 않게 음수로 둠. 첨부는 담지 않음(업로드 진행은 대화 화면의 업로드 상태 줄이
 * 보여 주고, 올라간 파일은 재조회 뒤에 나타남).
 */
export function buildSubmittedInquiryViewModel(input: {
  threadIdx: number;
  campaign: InquiryCampaignViewModel | null;
  body: string;
}): BigbirdInquiryViewModel {
  const now = new Date();
  const base = {
    isMine: true,
    createdAt: now,
    isDeleted: false,
    isRead: false,
    isEdited: false,
    senderId: null,
    attachment: null,
  };
  const messages: InquiryMessageViewModel[] = [];
  if (input.campaign) {
    messages.push({
      ...base,
      id: -1,
      kind: "campaignCard",
      body: toCampaignCardBody(input.campaign),
      campaign: {
        mainImageUrl: input.campaign.imageUrl,
        campaignCode: input.campaign.campaignCode,
        brandName: input.campaign.brandName,
        productName: input.campaign.productName,
      },
    });
  }
  if (input.body.trim()) {
    messages.push({
      ...base,
      id: -2,
      kind: "text",
      body: input.body,
      campaign: null,
    });
  }
  return {
    threadIdx: input.threadIdx,
    sequence: 0,
    campaignIdx: input.campaign?.campaignIdx ?? null,
    isRealtime: false,
    isFinished: false,
    status: "waiting",
    realtimePhase: null,
    createdAt: now,
    messages,
  };
}

export function transformInquiryCampaignDetailToViewModel(
  detail: InquiryCampaignDetail,
): InquiryCampaignDetailViewModel {
  return {
    imageUrl: detail.mainImageUrl || null,
    typeName: detail.campaignType || null,
    progressStatus: detail.progressStatus || null,
    period: toCampaignPeriod(
      detail.progressStartDate ?? null,
      detail.progressEndDate ?? null,
    ),
    shopCode: detail.shopCode || null,
  };
}

/** `2026-10-01`·`2026-10-31`을 시안 표기 `2026.10.01 ~ 2026.10.31`로 바꿈. 둘 중 하나라도 없으면 null. */
function toCampaignPeriod(start: string | null, end: string | null) {
  if (!start || !end) return null;
  return `${start.replaceAll("-", ".")} ~ ${end.replaceAll("-", ".")}`;
}

/**
 * 캠페인 문의 생성 직후 보내는 auto 메시지 본문. 운영 앱이 `JSON.parse`해 캠페인 카드를 그리므로
 * v2(`BigbirdChatModal.vue`의 `pickCampaignData`)와 같은 필드로 만듦.
 */
export function toCampaignCardBody(campaign: InquiryCampaignViewModel) {
  return JSON.stringify({
    mainImageUrl: campaign.imageUrl,
    campaignCode: campaign.campaignCode,
    brandName: campaign.brandName,
    productName: campaign.productName,
    campaignIdx: campaign.campaignIdx,
  });
}

// 구매자 목록의 시각은 "2026-10-01 10:00"(시간대 없음). 공백 형식은 Safari에서 읽지 못하는 경우가 있어 `T`로 바꿈.
function toListDate(value: string | null): Date | null {
  return value === null ? null : new Date(value.replace(" ", "T"));
}

const BUYER_STATUS = new Map<string, BuyerInquiryViewModel["status"]>([
  ["WAITING", "waiting"],
  ["REQUESTED", "requested"],
  ["IN_PROGRESS", "consulting"],
  ["ANSWERED", "done"],
]);

const BUYER_SOURCE = {
  PURCHASER_QUESTION: "purchaser",
  PRODUCT_QNA: "qna",
  INFLUENCER_QUESTION: "creator",
  CAMPAIGN_QNA: "campaignQna",
} as const satisfies Record<
  BuyerInquiry["sourceType"],
  BuyerInquiryViewModel["source"]
>;

export function transformBuyerInquiryToViewModel(
  inquiry: BuyerInquiry,
): BuyerInquiryViewModel {
  const source = BUYER_SOURCE[inquiry.sourceType];
  return {
    key: `${source}-${inquiry.inquiryIdx}`,
    inquiryIdx: inquiry.inquiryIdx,
    source,
    status: BUYER_STATUS.get(inquiry.status) ?? "unknown",
    statusCode: inquiry.status,
    campaignIdx: inquiry.campaignIdx,
    orderNumber: inquiry.orderNumber,
    writerName: inquiry.writerName,
    body: inquiry.body === null ? null : toPlainBody(inquiry.body),
    writeTime: toListDate(inquiry.writeTime),
    threadUserIdx: inquiry.threadUserIdx,
    userIdx: inquiry.userIdx,
    sequence: inquiry.sequence ?? null,
    preview: toPlainBody(inquiry.body ?? ""),
    lastActivityAt: toListDate(inquiry.writeTime),
    hasUnread: inquiry.hasUnread,
    brandName: inquiry.brandName || null,
    campaignName: inquiry.campaignName || null,
    shopName: inquiry.shopName || null,
    creatorNickname: inquiry.influencerNickname || null,
  };
}

export function transformBuyerInquiryDetailToViewModel(
  detail: BuyerInquiryDetail,
): BuyerInquiryDetailViewModel {
  return {
    writerName: detail.writerName,
    email: detail.email,
    phoneNumber: detail.phoneNumber,
    orderNumber: detail.orderNumber,
    // Figma 주문일은 날짜만 YYYY.MM.DD. 서버는 `yyyy-MM-dd HH:mm:ss`라 앞 10자리만 씀.
    orderDate:
      detail.orderDate && detail.orderDate.slice(0, 10).replaceAll("-", "."),
    paymentAmount: detail.paymentAmount,
    campaignType: detail.campaignType,
    campaignCode: detail.campaignCode,
    shopCode: detail.shopCode,
    progressStatus: detail.progressStatus,
    progressStartDate: detail.progressStartDate,
    progressEndDate: detail.progressEndDate,
    creatorNickname: detail.influencerNickname || null,
    imageUrl: detail.mainImageUrl,
    name:
      toProductName(detail.brandName ?? "", detail.productName ?? "") || null,
  };
}

/** 주문/상품 정보를 상세 패널의 상품 표시(이름은 "브랜드 상품명")로 바꿈. */
export function transformPurchaserQuestionInfoToViewModel(
  info: PurchaserQuestionInfo,
): BuyerProductViewModel {
  return {
    name: toProductName(info.brandName, info.productName),
    imageUrl: info.mainImageUrl,
  };
}

export function transformQnaListToViewModel(
  response: QnaDetailList,
): QnaItemViewModel[] {
  return response.list.map(({ campaignInfo, inquiryInfo, replyInfo }) => ({
    inquiryIdx: inquiryInfo.inquiryIdx,
    productName: campaignInfo.productName,
    productImageUrl: campaignInfo.mainImageUrl,
    optionName: campaignInfo.optionName,
    inquiryType: inquiryInfo.inquiryType,
    question: {
      body: toPlainBody(inquiryInfo.body),
      writtenAt: toDate(inquiryInfo.writeTime),
      isDeleted: inquiryInfo.deleteTime != null,
    },
    // 답변이 없으면 객체가 비어 있음. 지워진 답변은 소프트삭제라 deleteTime과 함께 오고, 삭제 안내로 그림.
    reply:
      replyInfo.replyIdx == null || replyInfo.body == null
        ? null
        : {
            replyIdx: replyInfo.replyIdx,
            body: toPlainBody(replyInfo.body),
            writtenAt: replyInfo.writeTime ? toDate(replyInfo.writeTime) : null,
            isRead: replyInfo.readTime != null,
            isDeleted: replyInfo.deleteTime != null,
          },
  }));
}
