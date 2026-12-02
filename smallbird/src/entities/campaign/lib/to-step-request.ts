import { docToHtml, normalizeRichTextDoc } from "@/shared/lib/rich-text";

import type {
  CampaignAddress,
  CampaignDraft,
  CampaignMedia,
  CampaignSavedStep,
} from "../model/draft";

// 단계별 수정(A-5.x) 요청 본문. 서버는 단계 단위로 덮어써서 보내지 않거나 null인 칸을 비우므로, 입력 전 값은 null로 보냄.

function textOrNull(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function toAddressRequest(address: CampaignAddress | null) {
  if (!address) return null;
  return {
    zonecode: address.zonecode,
    address: address.address,
    detail: textOrNull(address.detail),
  };
}

function toAttachmentRequest(media: CampaignMedia) {
  return { attachmentIdx: media.attachmentIdx };
}

/** 파일 번호 또는 영상 주소(둘 다 있으면 서버는 번호를 우선함). */
export type DetailMediaRequest =
  { attachmentIdx: number | null } | { url: string };

/**
 * 상세 이미지/동영상 한 칸. 번호가 있으면 번호, 번호 없이 서버에서 온 영상 주소(v2)는 주소를 보냄. 아직 올리지 않은
 * 파일(`file`)의 `blob:` 주소는 서버가 모르므로 보내지 않음.
 */
function toDetailMediaRequests(detailMedia: CampaignMedia[]) {
  return detailMedia.flatMap((media): DetailMediaRequest[] => {
    if (media.attachmentIdx !== null) return [toAttachmentRequest(media)];
    if (media.file) return [];
    return [{ url: media.url }];
  });
}

const EMPTY_PRODUCT_REQUEST = {
  productName: null,
  quantityPerInfluencer: null,
  productPrice: null,
  returnAddress: null,
  returnShippingFee: null,
  returnContact: null,
  rentalReturnAddress: null,
  rentalReturnShippingFee: null,
  rentalReturnContact: null,
  storeName: null,
  storeAddress: null,
  visitCouponCode: null,
  visitBenefit: null,
};

/** 유형에 맞는 칸만 채우고 나머지는 null(A-5.2). 회수·대여를 고르지 않았으면 그 칸도 비움. */
function toProductRequest({ info, product }: CampaignDraft) {
  if (info.campaignType === "PRODUCT_DELIVERY") {
    return {
      ...EMPTY_PRODUCT_REQUEST,
      productName: textOrNull(product.productName),
      quantityPerInfluencer: product.quantityPerCreator,
      productPrice: product.productPrice,
      ...(product.returnRequired && {
        returnAddress: toAddressRequest(product.returnAddress),
        returnShippingFee: product.returnShippingFee,
        returnContact: textOrNull(product.returnContact),
      }),
      ...(product.rental && {
        rentalReturnAddress: toAddressRequest(product.rentalReturnAddress),
        rentalReturnShippingFee: product.rentalReturnShippingFee,
        rentalReturnContact: textOrNull(product.rentalReturnContact),
      }),
    };
  }
  if (info.campaignType === "STORE_VISIT") {
    return {
      ...EMPTY_PRODUCT_REQUEST,
      storeName: textOrNull(product.storeName),
      storeAddress: toAddressRequest(product.storeAddress),
      visitCouponCode: textOrNull(product.visitCouponCode),
      visitBenefit: textOrNull(product.visitBenefit),
    };
  }
  return EMPTY_PRODUCT_REQUEST;
}

const RAW_STEP_REQUEST_BUILDERS = {
  info: ({ info }: CampaignDraft) => ({
    name: textOrNull(info.name),
    brandIdx: info.brandIdx,
    campaignType: info.campaignType,
    startDate: info.startDate,
  }),
  product: toProductRequest,
  creator: ({ creator }: CampaignDraft) => ({ ...creator }),
  groupBuy: ({ groupBuy }: CampaignDraft) => ({
    groupBuyingProductName: textOrNull(groupBuy.productName),
    productCategoryIdx: groupBuy.categoryIdx,
    productMiddleCategoryIdx: groupBuy.middleCategoryIdx,
    recommendedConsumerPrice: groupBuy.recommendedPrice,
    purchasePrice: groupBuy.price,
  }),
  addOns: ({ addOns }: CampaignDraft) => ({ addOns }),
  // 서식 필드 네 개는 저장마다 모두 보냄(빠진 필드는 서버가 비움). 원본이 null이면 HTML도 null(A-5.6).
  intro: ({ intro }: CampaignDraft) => {
    const descriptionDoc = normalizeRichTextDoc(intro.descriptionDoc);
    const noticeDoc = normalizeRichTextDoc(intro.noticeDoc);
    return {
      mainImage: intro.mainImage ? toAttachmentRequest(intro.mainImage) : null,
      detailMedia: toDetailMediaRequests(intro.detailMedia),
      description: textOrNull(intro.description),
      notice: textOrNull(intro.notice),
      descriptionDoc,
      descriptionHtml: docToHtml(descriptionDoc),
      noticeDoc,
      noticeHtml: docToHtml(noticeDoc),
      titleHashtags: intro.titleHashtags,
      contentHashtags: intro.contentHashtags,
    };
  },
  conditions: ({ conditions }: CampaignDraft) => ({
    headcount: conditions.headcount,
    rewardPerInfluencer: conditions.rewardPerCreator,
    postingPeriodMonths: conditions.postingPeriodMonths,
    secondaryCopyright: conditions.secondaryCopyright,
  }),
} satisfies Record<CampaignSavedStep, (draft: CampaignDraft) => object>;

export type CampaignStepRequests = {
  [S in CampaignSavedStep]: ReturnType<(typeof RAW_STEP_REQUEST_BUILDERS)[S]>;
};

// 단계 키와 반환 타입을 짝지은 모양으로 다시 적어야 제네릭 `step`으로 꺼낸 함수의 반환 타입이 맞춰짐.
const STEP_REQUEST_BUILDERS: {
  [S in CampaignSavedStep]: (draft: CampaignDraft) => CampaignStepRequests[S];
} = RAW_STEP_REQUEST_BUILDERS;

export function toStepRequest<S extends CampaignSavedStep>(
  step: S,
  draft: CampaignDraft,
): CampaignStepRequests[S] {
  return STEP_REQUEST_BUILDERS[step](draft);
}
