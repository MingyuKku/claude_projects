import type { RichTextDoc } from "@/shared/lib/rich-text";

export const POSTING_GUIDE_METHODS = ["AI", "MANUAL"] as const;
export type PostingGuideMethod = (typeof POSTING_GUIDE_METHODS)[number];

export const POSTING_GUIDE_STATUSES = [
  "DRAFT",
  "CONFIRMED",
  "SKIPPED",
] as const;
export type PostingGuideStatus = (typeof POSTING_GUIDE_STATUSES)[number];

/** 화면이 쓰는 가이드. 모르는 방식·상태 코드는 null. */
export interface PostingGuide {
  method: PostingGuideMethod | null;
  status: PostingGuideStatus | null;
  basicCondition: PostingGuideBasicCondition;
  /** 예시 탭의 콘텐츠 개요(300자). */
  contentGuide: string;
  /** 예시 카드(서버 순서). 카드마다 바로 저장하는 API라 폼 상태가 아니라 서버 값을 그대로 씀. */
  examples: PostingGuideExample[];
  needsAttention: boolean;
}

export type PostingGuideMediaType = "IMAGE" | "VIDEO";

/** 예시 카드. 이미지는 파일 여러 장, 영상은 1개. */
export interface PostingGuideExample {
  idx: number;
  mediaType: PostingGuideMediaType;
  files: { idx: number; url: string | null }[];
  title: string;
  comment: string;
  /** 영상 구간(유튜브·틱톡·릴스 캠페인만). 서버 값 "MM:SS"·"HH:MM:SS" 그대로. */
  timecodes: { idx: number; start: string; end: string }[];
}

/** 기본 조건(`PUT …/basic-condition`). 보낸 값으로 전체 교체됨. */
export interface PostingGuideBasicCondition {
  minPhotoCount: number | null;
  minVideoCount: number | null;
  /**
   * 필수 키워드(해시태그) 한 목록(REQ-14-0018, 필수 해시태그 칸 삭제). 서버 키워드·해시태그를 합쳐 읽고,
   * 저장할 때 같은 목록을 둘 다에 보냄(사용자 2026-12-03).
   */
  requiredKeywords: string[];
  notice: string;
  /** 유의 사항 서식 원본(B-57). 서식 없이 저장된 예전 가이드는 null이라 글자로 엶. */
  noticeDoc: RichTextDoc | null;
  referenceUrls: string[];
  /** 사진·영상 필수 여부. 화면에 입력칸이 없지만 전체 교체라 받은 값을 그대로 돌려 보냄. */
  photoType: string | null;
  videoType: string | null;
}

export interface PostingGuidePreview {
  campaignName: string;
  /** 서버가 주는 유형 이름(DB 값) 그대로. */
  campaignType: string | null;
  /** "2025.12.12 - 2026.12.12". 서버 값이 없으면 null. */
  period: string | null;
  campaignCode: string;
  brandName: string | null;
  brandImageUrl: string | null;
  guide: PostingGuide;
}

export interface PostingGuidePayment {
  cost: number;
  balance: number;
  shortfallAmount: number;
  isPaid: boolean;
}

/** 기본 조건 입력 제한(요구명세 REQ-14-0085, 시안 14165:272858). */
export const POSTING_GUIDE_LIMITS = {
  keywordCount: 10,
  noticeLength: 300,
  contentGuideLength: 300,
  exampleTitleLength: 100,
  exampleCommentLength: 100,
  mediaCountDigits: 2,
} as const;

export function createEmptyBasicCondition(): PostingGuideBasicCondition {
  return {
    minPhotoCount: null,
    minVideoCount: null,
    requiredKeywords: [],
    notice: "",
    noticeDoc: null,
    referenceUrls: [],
    photoType: null,
    videoType: null,
  };
}

/** 확정에 필요한 값(시안의 필수 *: 사진 수·영상 수·필수 키워드)이 다 있는지. */
export function isBasicConditionComplete(
  condition: PostingGuideBasicCondition,
) {
  return (
    condition.minPhotoCount !== null &&
    condition.minVideoCount !== null &&
    condition.requiredKeywords.length > 0
  );
}
