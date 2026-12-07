import { docToHtml, normalizeRichTextDoc } from "@/shared/lib/rich-text";

import {
  POSTING_GUIDE_METHODS,
  POSTING_GUIDE_STATUSES,
} from "../model/posting-guide";

import type {
  PostingGuide,
  PostingGuideBasicCondition,
  PostingGuidePayment,
  PostingGuidePreview,
} from "../model/posting-guide";
import type {
  PostingGuidePaymentResponse,
  PostingGuidePreviewResponse,
  PostingGuideResponse,
} from "../model/posting-guide-schema";

function pick<T extends string>(codes: readonly T[], value: string | null) {
  return codes.find((code) => code === value) ?? null;
}

export function transformPostingGuide(
  response: PostingGuideResponse,
): PostingGuide {
  return {
    method: pick(POSTING_GUIDE_METHODS, response.creationMethod),
    status: pick(POSTING_GUIDE_STATUSES, response.status),
    basicCondition: {
      minPhotoCount: response.minPhotoCount,
      minVideoCount: response.minVideoCount,
      // 예전에 따로 저장된 키워드·해시태그를 합침. 합쳐서 10개를 넘을 수 있지만 서버 개수 제한이 없어(Swagger)
      // 지우지 않고 보이고, 화면은 새로 넣는 것만 막음.
      requiredKeywords: [
        ...new Set([
          ...response.requiredKeywords,
          ...response.requiredHashtags,
        ]),
      ],
      notice: response.notice ?? "",
      noticeDoc: normalizeRichTextDoc(response.noticeDoc),
      referenceUrls: response.referenceUrls,
      photoType: response.photoType,
      videoType: response.videoType,
    },
    contentGuide: response.contentGuide ?? "",
    examples: response.examples.map((example) => ({
      idx: example.idx,
      mediaType: example.mediaType === "VIDEO" ? "VIDEO" : "IMAGE",
      files: example.files.map((file) => ({ idx: file.idx, url: file.url })),
      title: example.title ?? "",
      comment: example.comment ?? "",
      timecodes: example.timecodes.map((timecode) => ({
        idx: timecode.idx,
        start: timecode.startTime ?? "00:00",
        end: timecode.endTime ?? timecode.timecode,
      })),
    })),
    needsAttention: response.needsAttention,
  };
}

/** 기본 조건 저장 요청. 포스팅 수는 1회 고정(REQ-14-0018, 시안 11/19 입력 삭제)이라 1을 보냄. */
export function toBasicConditionRequest(condition: PostingGuideBasicCondition) {
  const noticeDoc = normalizeRichTextDoc(condition.noticeDoc);
  return {
    postingCount: 1,
    minPhotoCount: condition.minPhotoCount,
    minVideoCount: condition.minVideoCount,
    requiredKeywords: condition.requiredKeywords,
    // 해시태그는 따로 보내지 않음. 전체 교체 API라 예전 값은 지워지며, 읽을 때 합친 값은 키워드로 남음.
    requiredHashtags: null,
    notice: condition.notice.trim() || null,
    // 서식 원본과 표시용 HTML(크리에이터 앱용, B-57). 서식 없이 쓴 예전 가이드는 원본이 없어 글자로 엶.
    noticeDoc,
    noticeHtml: docToHtml(noticeDoc),
    referenceUrls: condition.referenceUrls,
    photoType: condition.photoType,
    videoType: condition.videoType,
  };
}

/** 미리보기. 진행 기간 "yyyy.MM.dd~yyyy.MM.dd"는 시안처럼 " - "로 잇는다. */
export function transformPostingGuidePreview(
  response: PostingGuidePreviewResponse,
): PostingGuidePreview {
  return {
    campaignName: response.campaignName,
    campaignType: response.campaignType,
    period: response.progressPeriod?.split("~").join(" - ") ?? null,
    campaignCode: response.campaignCode,
    brandName: response.brandName,
    brandImageUrl: response.brandImageUrl,
    guide: transformPostingGuide(response.guide),
  };
}

export function transformPostingGuidePayment(
  response: PostingGuidePaymentResponse,
): PostingGuidePayment {
  return {
    cost: response.cost,
    balance: response.balance,
    shortfallAmount: response.shortfallAmount,
    isPaid: response.alreadyPaid,
  };
}
