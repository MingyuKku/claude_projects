import { useCallback, useEffect, useMemo } from "react";
import useSWR, { useSWRConfig } from "swr";

import { ApiError, deviceHeaders, isApiError, serverApiV3 } from "@/shared/api";
import { ENV } from "@/shared/config";
import { useInfiniteList } from "@/shared/lib";

import {
  applyDeletedMessage,
  applyDeletedQnaReply,
} from "../lib/apply-deleted";
import { getAttachmentKind } from "../lib/attachment-rules";
import {
  transformBuyerInquiryDetailToViewModel,
  transformBuyerInquiryToViewModel,
  transformPurchaserQuestionInfoToViewModel,
  transformQnaListToViewModel,
  transformInquiryCampaignDetailToViewModel,
  transformInquiryCampaignToViewModel,
  transformInquiryMessagesToViewModels,
  transformBigbirdInquiryDetailMessages,
  transformBigbirdInquiryListItemToViewModel,
} from "../lib/transform-inquiry";
import {
  bigbirdInquiryDetailSchema,
  bigbirdInquiryListSchema,
  buyerInquiryDetailSchema,
  campaignTimelineSchema,
  inquiryThreadListSchema,
  buyerInquiryListSchema,
  INQUIRY_SOURCE_TYPE,
  buyerCreatorOptionsSchema,
  createInquiryThreadResultSchema,
  inquiryCampaignDetailSchema,
  inquiryCampaignListSchema,
  deletedInquiryMessageSchema,
  inquiryUserSchema,
  purchaserQuestionInfoSchema,
  qnaDetailListSchema,
  qnaReplyInfoSchema,
  replyResultSchema,
  sendInquiryMessageResultSchema,
  simpleResultSchema,
  uploadInquiryAttachmentResultSchema,
} from "../model/schema";
import {
  useBuyerAccountChanges,
  useInquirySummaryChanges,
} from "./helpdesk-changes";
import { useCoalescedRefresh } from "./use-coalesced-refresh";
import { useInquiryUpdatePolling } from "./use-inquiry-updates";
import { useLiveInquiries } from "./use-live-inquiries";

import type {
  BigbirdInquiryViewModel,
  BuyerInquirySource,
  BuyerInquiryViewModel,
  DeletedInquiryMessage,
  InquirySourceType,
  InquiryThread,
  QnaReplyInfo,
  RealtimeAlarm,
} from "../model/schema";

// 첨부 업로드 경로의 {service} 값. v2는 문자열 "undefined"를 보냈고 V3 명세는 허용 값을 적지 않아 백엔드 답변 전 임시값.
// ponytail: 답변이 오면 이 상수만 바꿈(경로의 {type}은 파일 종류 image|video).
// 문서는 전용 {type}이 없어(file·document·pdf 모두 400) image 경로로 올림. image 경로는 확장자를 그대로 저장함(2026-10-29 확인).
export const ATTACHMENT_UPLOAD_SERVICE = "help";

export type InquiryThreadStatusFilter = "ALL" | InquiryThread["status"];

// V3는 v2 로직을 감싼 것이라, 실패를 HTTP 200 + `result: false`로 주는 경로가 있음.
// 이 경우도 요청 실패로 다룸. 오류 본문은 형태가 정의되지 않아 읽지 않음.
function ensureSucceeded<T extends { result: boolean }>(response: T): T {
  if (!response.result) throw new ApiError(200, response);
  return response;
}

/** 한 번에 받는 목록 건수. 스크롤이 끝에 닿으면 다음 건수를 이어 받음. */
const BIGBIRD_INQUIRY_PAGE_SIZE = 20;

export async function fetchBigbirdInquiryPage(
  threadUserIdx: number,
  status: InquiryThreadStatusFilter,
  offset: number,
) {
  try {
    const response = await serverApiV3.get("/help/bigbird-inquiry", {
      params: {
        threadUserIdx,
        status,
        offset,
        limit: BIGBIRD_INQUIRY_PAGE_SIZE,
      },
    });
    const { list, hasMore } = ensureSucceeded(
      bigbirdInquiryListSchema.parse(response),
    );
    return {
      inquiries: list.map(transformBigbirdInquiryListItemToViewModel),
      hasMore,
    };
  } catch (error) {
    // 명세상 404는 "유저가 없거나 대화 내역이 없음". 세션의 내 threadUserIdx로
    // 조회하므로 문의가 없는 것으로 봄. 다른 오류는 문의 없음으로 바꾸지 않음.
    if (isApiError(error) && error.status === 404)
      return { inquiries: [], hasMore: false };
    throw error;
  }
}

type BigbirdInquiryPage = Awaited<ReturnType<typeof fetchBigbirdInquiryPage>>;

/** 빅버드 문의 목록(무한 스크롤). 대화는 문의를 열 때 따로 받음. `threadUserIdx`는 세션 값. */
export function useBigbirdInquiries(
  threadUserIdx: number | undefined,
  status: InquiryThreadStatusFilter = "ALL",
) {
  const { data, isLoading, isValidating, error, size, setSize, mutate } =
    useInfiniteList(
      (index, previous: BigbirdInquiryPage | null) =>
        threadUserIdx === undefined || (previous && !previous.hasMore)
          ? null
          : [
              "bigbird-inquiries",
              threadUserIdx,
              status,
              index * BIGBIRD_INQUIRY_PAGE_SIZE,
            ],
      ([, idx, selectedStatus, offset]: readonly [
        string,
        number,
        InquiryThreadStatusFilter,
        number,
      ]) => fetchBigbirdInquiryPage(idx, selectedStatus, offset),
      // 운영자 답장은 탭으로 돌아올 때 다시 받아 보여 줌. 앱 전체 기본은 꺼져 있어서(SWRProvider) 이 화면만 켬.
      // 첫 쪽만 다시 받으면 앞쪽 순서가 바뀐 만큼 offset이 밀려 쪽 사이 항목이 빠지거나 겹치므로 불러 둔 쪽을 모두 받음.
      { revalidateOnFocus: true, revalidateAll: true },
    );
  // 열어 둔 대화(타임라인·상세)도 같은 시점에 다시 받음. 상세는 받으면 운영 답장이 읽음 처리되므로 탭이 가려져
  // 있으면 받지 않고, 탭으로 돌아올 때 상세 훅의 포커스 재조회가 받음(보지 않은 답장이 읽음이 되지 않게).
  const { mutate: mutateGlobal } = useSWRConfig();
  const refreshAll = useCallback(
    () =>
      Promise.all([
        mutate(),
        mutateGlobal(
          (key) =>
            Array.isArray(key) &&
            (key[0] === CAMPAIGN_TIMELINE_KEY ||
              (key[0] === INQUIRY_DETAIL_KEY && isPageVisible())),
        ),
      ]),
    [mutate, mutateGlobal],
  );
  // 전송 직후 재조회와 Firestore 변경 신호가 겹쳐도 요청은 한 번만 보냄. 단순 재조회는 이것을 씀.
  const refresh = useCoalescedRefresh(refreshAll);
  // 운영자 답장·상태 변경이 summary에 반영되면 목록과 열어 둔 대화를 다시 받음.
  useInquirySummaryChanges(threadUserIdx, refresh);
  const flat = useMemo(() => data?.flatMap((page) => page.inquiries), [data]);
  // 실시간 상담의 연결·종료 상태를 합침(상담 중·요청 실패 표시).
  const inquiries = useLiveInquiries(threadUserIdx, flat);
  const hasMore = data?.at(-1)?.hasMore ?? false;

  // 방금 만든 문의를 서버 목록이 오기 전에 맨 앞에 먼저 보여 줌(재조회가 끝나면 서버 값으로 바뀜).
  function addInquiry(created: BigbirdInquiryViewModel) {
    void mutate(
      (pages) => {
        const [first, ...rest] = pages ?? [];
        if (pages?.some((page) => page.inquiries.some(isSameThread(created))))
          return pages;
        return [
          {
            inquiries: [created, ...(first?.inquiries ?? [])],
            hasMore: first?.hasMore ?? false,
          },
          ...rest,
        ];
      },
      { revalidate: false },
    );
    // revalidate 옵션은 첫 쪽만 다시 받아, 여러 쪽을 불러 둔 목록의 offset이 밀림. 불러 둔 쪽 전체를 다시 받음.
    void mutate();
  }

  // 목록 끝 표식 effect가 렌더마다 다시 걸려 다음 쪽을 두 번 받지 않게 함수를 고정함.
  const loadMore = useCallback(
    () => void setSize((current) => current + 1),
    [setSize],
  );

  return {
    inquiries,
    isLoading,
    isError: Boolean(error),
    hasMore,
    isLoadingMore: isValidating && size > (data?.length ?? 0),
    loadMore,
    mutate,
    addInquiry,
    refresh,
  };
}

const isSameThread =
  (target: BigbirdInquiryViewModel) => (item: BigbirdInquiryViewModel) =>
    item.threadIdx === target.threadIdx;

const INQUIRY_DETAIL_KEY = "bigbird-inquiry-detail";

const isPageVisible = () => document.visibilityState === "visible";

/** 문의 한 건의 대화 전문. 이 API를 부르면 운영 답장이 읽음 처리됨. 캠페인 문의는 타임라인을 쓰므로 부르지 않음. */
export function useBigbirdInquiryDetail(
  threadUserIdx: number | undefined,
  threadIdx: number | undefined,
  isEnabled: boolean,
) {
  const { data, isLoading, error, mutate } = useSWR(
    isEnabled && threadUserIdx !== undefined && threadIdx !== undefined
      ? [INQUIRY_DETAIL_KEY, threadUserIdx, threadIdx]
      : null,
    async ([, userIdx, idx]) => {
      const response = await serverApiV3.get(`/help/bigbird-inquiry/${idx}`, {
        params: { threadUserIdx: userIdx },
      });
      const { data: thread } = ensureSucceeded(
        bigbirdInquiryDetailSchema.parse(response),
      );
      return transformBigbirdInquiryDetailMessages(thread.messages);
    },
    { revalidateOnFocus: true },
  );
  /** 삭제 응답으로 그 메시지만 삭제 표시로 바꿈(다시 받지 않음). */
  const markDeleted = (deleted: DeletedInquiryMessage) =>
    mutate((current) => current && applyDeletedMessage(current, deleted), {
      revalidate: false,
    });
  return {
    messages: data,
    isLoading,
    isError: Boolean(error),
    mutate,
    markDeleted,
  };
}

const CAMPAIGN_TIMELINE_KEY = "campaign-timeline";

/** 캠페인에 걸린 모든 스레드(종료 뒤 다시 열린 것, 실시간 상담 구간 포함)의 메시지를 시간순으로 합친 대화. */
export async function fetchCampaignTimeline(campaignIdx: number) {
  try {
    const response = await serverApiV3.get("/help/thread/campaign-timeline", {
      params: { campaignIdx },
    });
    const { data } = ensureSucceeded(campaignTimelineSchema.parse(response));
    return transformInquiryMessagesToViewModels(data);
  } catch (error) {
    // 명세상 404는 이 계정이 문의를 한 번도 하지 않은 경우뿐이라 빈 대화로 봄.
    if (isApiError(error) && error.status === 404) return [];
    throw error;
  }
}

/** 선택한 캠페인 문의의 합쳐진 대화. 캠페인이 없는 기타 문의는 조회하지 않음. */
export function useCampaignTimeline(campaignIdx: number | null | undefined) {
  const { data, isLoading, error, mutate } = useSWR(
    campaignIdx == null ? null : [CAMPAIGN_TIMELINE_KEY, campaignIdx],
    ([, idx]) => fetchCampaignTimeline(idx),
    { revalidateOnFocus: true },
  );
  /** 삭제 응답으로 그 메시지만 삭제 표시로 바꿈(다시 받지 않음). */
  const markDeleted = (deleted: DeletedInquiryMessage) =>
    mutate((current) => current && applyDeletedMessage(current, deleted), {
      revalidate: false,
    });
  return {
    messages: data,
    isLoading,
    isError: Boolean(error),
    mutate,
    markDeleted,
  };
}

export async function fetchInquiryCampaignDetail(campaignIdx: number) {
  const response = await serverApiV3.get(
    `/help/thread/campaign/${campaignIdx}`,
  );
  return transformInquiryCampaignDetailToViewModel(
    ensureSucceeded(inquiryCampaignDetailSchema.parse(response)),
  );
}

/** 상세 정보 패널의 진행 상태·공구샵 코드 등. 캠페인이 없는(기타) 문의는 부르지 않음. */
export function useInquiryCampaignDetail(campaignIdx: number | null) {
  const { data, isLoading, error } = useSWR(
    campaignIdx === null
      ? null
      : (["inquiry-campaign-detail", campaignIdx] as const),
    ([, idx]) => fetchInquiryCampaignDetail(idx),
  );
  return { detail: data, isLoading, isError: Boolean(error) };
}

/**
 * 필터용 출처(구매자 문의·크리에이터 문의 화면). 주면 그 유형 문의가 실제로 있는 캠페인·크리에이터만 오고,
 * 생략하면 전체(Swagger 2.2.4.12 `c-client-campaign`·`influencer-filter`).
 */
export type InquiryFilterSourceType =
  typeof INQUIRY_SOURCE_TYPE.purchaser | typeof INQUIRY_SOURCE_TYPE.creator;

export async function fetchInquiryCampaigns(
  sourceType?: InquiryFilterSourceType,
) {
  const response = await serverApiV3.get("/help/c-client-campaign", {
    params: { sourceType },
  });
  const { list } = ensureSucceeded(inquiryCampaignListSchema.parse(response));
  return list.map(transformInquiryCampaignToViewModel);
}

/**
 * 새 문의에서 고를 수 있는 캠페인 목록. 계정이 바뀌면 다른 목록이라 세션 값을 키에 넣음.
 * 목록 필터는 `sourceType`을 줘 해당 문의가 있는 캠페인만 받고, 이름 찾기 등은 생략해 전체를 받음.
 */
export function useInquiryCampaigns(
  threadUserIdx: number | undefined,
  sourceType?: InquiryFilterSourceType,
) {
  const { data, isLoading, error, mutate } = useSWR(
    threadUserIdx === undefined
      ? null
      : ["inquiry-campaigns", threadUserIdx, sourceType],
    () => fetchInquiryCampaigns(sourceType),
  );
  return { campaigns: data, isLoading, isError: Boolean(error), mutate };
}

/** 선택한 캠페인에 참여한 크리에이터 옵션. `sourceType`은 캠페인 목록과 같은 뜻. */
export function useBuyerCreatorOptions(
  campaignIdx: number | undefined,
  sourceType?: InquiryFilterSourceType,
) {
  const { data, isLoading, error } = useSWR(
    campaignIdx === undefined
      ? null
      : ["buyer-creator-options", campaignIdx, sourceType],
    async ([, idx]) => {
      const response = await serverApiV3.get("/help/influencer-filter", {
        params: { campaignIdx: idx, sourceType },
      });
      return ensureSucceeded(buyerCreatorOptionsSchema.parse(response)).list;
    },
  );
  return { options: data, isLoading, isError: Boolean(error) };
}

/** 문의 남기기(게시판형) 문의를 만듦. 기타 문의는 `campaignIdx`가 null. */
export async function createBigbirdInquiry(campaignIdx: number | null) {
  const response = await serverApiV3.post("/help/thread", {
    isBoardType: true,
    campaignIdx,
  });
  return ensureSucceeded(createInquiryThreadResultSchema.parse(response)).data;
}

interface SendInquiryMessageArgs {
  threadIdx: number;
  body: string;
  isAuto?: boolean;
  /** 첨부 메시지면 업로드 응답의 값. 이때 `body`는 업로드 응답의 `url`(v2 동일). */
  attachmentIdx?: number | null;
}

/**
 * 메시지를 보내고 실제로 저장된 `threadIdx`를 돌려줌. 보낸 스레드가 그사이 종료됐으면
 * 서버가 새 스레드를 만들어 다른 값이 옴. 호출하는 쪽에서 요청한 값과 비교함.
 */
export async function sendInquiryMessage({
  threadIdx,
  body,
  isAuto = false,
  attachmentIdx = null,
}: SendInquiryMessageArgs) {
  // 기기 헤더: 매칭된 실시간 채팅방은 매칭 당시 기기만 쓸 수 있음(다른 기기는 409, 가이드 2026-11-03 5번).
  const response = await serverApiV3.post(
    "/help/thread/message",
    { threadIdx, body, attachmentIdx, isAuto },
    { headers: deviceHeaders() },
  );
  return ensureSucceeded(sendInquiryMessageResultSchema.parse(response))
    .threadIdx;
}

/**
 * 문의 스레드 종료(`PUT /v3/help/thread/{threadIdx}`). 빅버드·구매자·크리에이터 문의 공용이며 서버가 DB와 상담 문서의
 * `finishTime`을 함께 씀(백엔드 흐름도 프론트팀 가이드 2026-11-03).
 */
export async function closeBigbirdInquiry(threadIdx: number) {
  const response = await serverApiV3.put(
    `/help/thread/${threadIdx}`,
    undefined,
    {
      headers: deviceHeaders(),
    },
  );
  ensureSucceeded(simpleResultSchema.parse(response));
}

/** 파일 하나를 올리고 메시지로 보낼 `attachmentIdx`·`url`을 받음. 허용하지 않는 형식은 호출 전에 걸러야 함. */
export async function uploadInquiryAttachment(file: File) {
  const kind = getAttachmentKind(file);
  if (!kind) throw new Error(`허용하지 않는 첨부 형식: ${file.name}`);
  const form = new FormData();
  form.append("file", file);
  const response = await serverApiV3.post(
    `/help/message/${kind}/${ATTACHMENT_UPLOAD_SERVICE}`,
    form,
  );
  const { url, attachmentIdx, fileName, fileSize } = ensureSucceeded(
    uploadInquiryAttachmentResultSchema.parse(response),
  );
  return { url, attachmentIdx, fileName, fileSize };
}

/** 첨부 받기 주소(`GET /v3/help/file/download/{type}/{attachmentIdx}`). 바이너리 응답이라 링크로 엶. */
export function getAttachmentDownloadUrl(
  kind: "image" | "video",
  attachmentIdx: number,
) {
  return `${ENV.apiServerUrl}/v3/help/file/download/${kind}/${attachmentIdx}`;
}

export type BuyerInquiryStatusFilter =
  "all" | "waiting" | "consulting" | "done";
export interface BuyerInquiryFilters {
  sourceType: "ALL" | InquirySourceType;
  campaignIdx?: number;
  creatorThreadUserIdx?: number;
  /** 검색어(서버가 여러 항목에서 한 번에 찾음). 비어 있으면 검색하지 않음. */
  keyword?: string;
  /** 등록일 범위(포함), `yyyy-MM-dd`. 둘 다 있을 때만 씁니다. */
  startDate?: string;
  endDate?: string;
}

const BUYER_STATUS_PARAM = {
  all: "ALL",
  waiting: "WAITING",
  consulting: "IN_PROGRESS",
  done: "ANSWERED",
} as const;

/** 한 번에 받는 문의 수. 목록 끝까지 스크롤하면 다음 쪽을 받음. */
export const BUYER_INQUIRY_PAGE_SIZE = 20;

/**
 * 문의 목록 한 쪽. 크리에이터 문의 메뉴(`sources`에 creator)는 전용 목록 `GET /v3/help/influencer-inquiry`
 * (크리에이터 문의·캠페인 Q&A만, 요청·응답은 통합 목록과 같음)를 쓰고, 그 밖에는 `GET /v3/help/inquiry`.
 */
export async function fetchBuyerInquiryPage(
  status: BuyerInquiryStatusFilter,
  page: number,
  filters: BuyerInquiryFilters = { sourceType: "ALL" },
  sources?: readonly BuyerInquirySource[],
) {
  const isCreatorMenu = sources?.includes("creator") ?? false;
  const url = isCreatorMenu ? "/help/influencer-inquiry" : "/help/inquiry";
  const response = await serverApiV3.get(url, {
    params: {
      status: BUYER_STATUS_PARAM[status],
      sourceType: filters.sourceType,
      ...(filters.campaignIdx === undefined
        ? {}
        : { campaignIdx: filters.campaignIdx }),
      ...(filters.creatorThreadUserIdx === undefined
        ? {}
        : { influencerThreadUserIdx: filters.creatorThreadUserIdx }),
      // `searchType` 없이 `keyword`만 보내면 서버가 이름·주문번호·캠페인(상품)명·문의 유형명·최근 메시지(상품 Q&A는
      // 본문)를 한 번에 찾음(두 목록 모두 stage 2026-11-06 12:21 실측, Swagger에는 아직 없음). 11:33까지는 `keyword`만
      // 보내면 0건이라 `searchType`을 보냈음. 서버가 되돌리면 검색이 0건이 되므로 그때는 다시 `searchType`을 보내야 함.
      ...(filters.keyword ? { keyword: filters.keyword } : {}),
      ...(filters.startDate && filters.endDate
        ? { startDate: filters.startDate, endDate: filters.endDate }
        : {}),
      page,
      entrySize: BUYER_INQUIRY_PAGE_SIZE,
    },
  });
  const { list, pagingInfo } = ensureSucceeded(
    buyerInquiryListSchema.parse(response),
  );
  // ponytail: 통합 목록의 `ALL`은 두 메뉴 권한을 다 가진 계정에 크리에이터 행도 섞어 주므로 받은 뒤 이 메뉴 출처만 남김.
  // 구매자 메뉴 전용 목록이 생기면 지움.
  const inquiries = list.map(transformBuyerInquiryToViewModel);
  return {
    inquiries:
      sources && !isCreatorMenu
        ? inquiries.filter((inquiry) => sources.includes(inquiry.source))
        : inquiries,
    page: pagingInfo.page,
    totalPage: pagingInfo.totalPage,
    totalCount: pagingInfo.totalCount,
  };
}

/**
 * 구매자 문의·크리에이터 문의 메뉴의 통합 목록. 탭(상태)이 바뀌면 처음 쪽부터 다시 받음.
 * `sources`는 이 메뉴가 보여 줄 출처. `sourceType=ALL`이면 서버가 다른 메뉴 유형도 섞어 주므로 걸러 냄.
 */
export function useBuyerInquiries(
  status: BuyerInquiryStatusFilter,
  filters: BuyerInquiryFilters,
  sources: readonly BuyerInquirySource[],
  /** 목록의 구매자가 실시간 상담을 새로 요청했을 때(크롬 알림용). */
  onRealtimeAlarm?: (threadUserIdx: number, alarm: RealtimeAlarm) => void,
) {
  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useInfiniteList(
      (index, previous: { totalPage: number } | null) =>
        previous && index >= previous.totalPage
          ? null
          : [
              "buyer-inquiries",
              sources.join(),
              status,
              filters.sourceType,
              filters.campaignIdx,
              filters.creatorThreadUserIdx,
              filters.keyword,
              filters.startDate,
              filters.endDate,
              index + 1,
            ],
      ([
        ,
        ,
        filter,
        sourceType,
        campaignIdx,
        creatorThreadUserIdx,
        keyword,
        startDate,
        endDate,
        page,
      ]: readonly [
        string,
        string,
        BuyerInquiryStatusFilter,
        BuyerInquiryFilters["sourceType"],
        number | undefined,
        number | undefined,
        string | undefined,
        string | undefined,
        string | undefined,
        number,
      ]) =>
        fetchBuyerInquiryPage(
          filter,
          page,
          {
            sourceType,
            campaignIdx,
            creatorThreadUserIdx,
            keyword,
            startDate,
            endDate,
          },
          sources,
        ),
      { revalidateFirstPage: true },
    );
  const last = data?.[data.length - 1];
  const hasMore = last !== undefined && last.page < last.totalPage;
  const inquiries = useMemo(
    () => data?.flatMap((page) => page.inquiries),
    [data],
  );
  const { mutate: mutateGlobal } = useSWRConfig();
  const refreshAll = useCallback(async () => {
    // 열어 둔 구매자 대화를 먼저 받음. 대화 조회가 새 메시지를 읽음 처리하므로 목록을 같이 받으면
    // 읽기 전 값(hasUnread true)이 남음(stage 2026-11-02 확인). 실시간 상담은 Firestore 구독이라 따로 바뀜.
    await mutateGlobal(
      (key) => Array.isArray(key) && key[0] === "purchaser-messages",
    );
    await mutate();
  }, [mutate, mutateGlobal]);
  const refresh = useCoalescedRefresh(refreshAll);
  // Firestore 신호가 없는 행(Q&A, 새 상대)의 변경은 10초마다 변경 여부만 확인해 받음. 탭·필터·검색이 바뀌면 다시 시작하고,
  // Firestore 신호와 겹친 재조회는 같은 `refresh`(0.3초 합침)로 한 번에 처리함.
  useInquiryUpdatePolling(
    [
      sources.join(),
      status,
      filters.sourceType,
      filters.campaignIdx,
      filters.creatorThreadUserIdx,
      filters.keyword,
      filters.startDate,
      filters.endDate,
    ].join("|"),
    data !== undefined,
    {
      isCreatorMenu: sources.includes("creator"),
      status: BUYER_STATUS_PARAM[status],
      sourceType: filters.sourceType,
      campaignIdx: filters.campaignIdx,
      creatorThreadUserIdx: filters.creatorThreadUserIdx,
    },
    refresh,
  );
  // 구매자 메시지·상태 변경은 구매자 계정 Firestore 문서에 반영되므로 목록의 구매자들을 구독함.
  useBuyerAccountChanges(
    (inquiries ?? []).flatMap((inquiry) =>
      inquiry.threadUserIdx === null ? [] : [inquiry.threadUserIdx],
    ),
    refresh,
    onRealtimeAlarm,
  );
  // 구매자 메뉴에서 받은 쪽이 크리에이터 행뿐이면 보이는 행이 없어 목록 끝 감지가 일어나지 않으므로, 보일 행이 나오거나 끝날 때까지 이어 받음.
  const isLastPageHidden = last !== undefined && last.inquiries.length === 0;
  useEffect(() => {
    if (hasMore && isLastPageHidden && !isValidating) void setSize(size + 1);
  }, [hasMore, isLastPageHidden, isValidating, setSize, size]);
  return {
    inquiries,
    isLoading,
    isError: Boolean(error),
    isLoadingMore: isValidating && size > (data?.length ?? 0),
    hasMore,
    loadMore: () => void setSize(size + 1),
    mutate,
  };
}

/** 문의 상세 패널(`GET /v3/help/inquiry/{inquiryIdx}`). `sourceType`은 목록 행의 값 그대로. */
export async function fetchBuyerInquiryDetail(
  inquiryIdx: number,
  sourceType: InquirySourceType,
) {
  const response = await serverApiV3.get(`/help/inquiry/${inquiryIdx}`, {
    params: { sourceType },
  });
  return transformBuyerInquiryDetailToViewModel(
    ensureSucceeded(buyerInquiryDetailSchema.parse(response)),
  );
}

/** 문의 유저 정보(`GET /v3/help/user/{threadUserIdx}`). 광고주면 `nickname`이 회사명. */
export async function fetchInquiryUser(threadUserIdx: number) {
  const response = await serverApiV3.get(`/help/user/${threadUserIdx}`);
  return ensureSucceeded(inquiryUserSchema.parse(response)).data;
}

function useInquiryUser(threadUserIdx: number | null) {
  const { data } = useSWR(
    threadUserIdx === null ? null : ["inquiry-user", threadUserIdx],
    ([, idx]) => fetchInquiryUser(idx),
  );
  return data;
}

/** 문의자 프로필 이미지 주소. 받지 못하면(실패·없음) 기본 아바타를 쓰도록 `undefined`. */
export function useInquiryUserImage(threadUserIdx: number | null) {
  return useInquiryUser(threadUserIdx)?.profileImage ?? undefined;
}

/** 문의 유저의 회사명(광고주 말풍선 이름). 받지 못하면 `undefined`. */
export function useInquiryUserName(threadUserIdx: number | null) {
  return useInquiryUser(threadUserIdx)?.nickname ?? undefined;
}

/** 구매자 문의 상세의 상품(`GET /v3/help/c-purchaser-questionInfo/{orderNumber}`). 상품 Q&A처럼 주문번호가 없으면 조회하지 않음. */
export async function fetchBuyerProduct(orderNumber: string) {
  const response = await serverApiV3.get(
    `/help/c-purchaser-questionInfo/${encodeURIComponent(orderNumber)}`,
  );
  return transformPurchaserQuestionInfoToViewModel(
    ensureSucceeded(purchaserQuestionInfoSchema.parse(response)).list,
  );
}

export function useBuyerProduct(orderNumber: string | null) {
  const { data, isLoading, error } = useSWR(
    orderNumber === null ? null : ["buyer-product", orderNumber],
    ([, order]) => fetchBuyerProduct(order),
  );
  return { product: data, isLoading, isError: Boolean(error) };
}

export function useBuyerInquiryDetail(inquiry: BuyerInquiryViewModel) {
  const { data, isLoading, error, mutate } = useSWR(
    ["buyer-inquiry-detail", inquiry.source, inquiry.inquiryIdx],
    () =>
      fetchBuyerInquiryDetail(
        inquiry.inquiryIdx,
        INQUIRY_SOURCE_TYPE[inquiry.source],
      ),
  );
  return { detail: data, isLoading, isError: Boolean(error), mutate };
}

/**
 * 구매자·크리에이터 문의 대화: `GET /v3/help/thread?threadUserIdx={행의 threadUserIdx}&type=client&campaignIdx=`(백엔드 확정
 * 2026-11-04). 스레드별 배열로 오므로 목록 행의 `inquiryIdx`(= threadIdx)와 같은 스레드의 메시지만 보여 주고 나머지
 * 스레드(게시판형으로 올라온 별개 문의)는 버림. `*-campaign-timeline`은 같은 캠페인의 모든 스레드를 합치는 API라 채팅창에
 * 쓰지 않음. 서버가 이 API에서는 광고주 메시지를 isUserMessage true로 줌. 404나 해당 스레드가 없으면 빈 대화.
 */
export async function fetchThreadConversation(
  threadUserIdx: number,
  campaignIdx: number,
  inquiryIdx: number,
) {
  try {
    const response = await serverApiV3.get("/help/thread", {
      params: { threadUserIdx, type: "client", campaignIdx },
    });
    const { data } = ensureSucceeded(inquiryThreadListSchema.parse(response));
    const thread = data.find((item) => item.threadIdx === inquiryIdx);
    return {
      /** 이 스레드가 지금 실시간 상담 중인지(boardType false + 안 끝남). 자동 일반 전환은 대화를 다시 받으면 바로 반영됨. */
      isRealtime: thread?.boardType === false && thread.finishTime === null,
      /** 끝난 실시간 스레드의 종료 시각(ms). 실시간이 아니거나 안 끝났으면 null. */
      realtimeFinishedAt:
        thread?.boardType === false && thread.finishTime !== null
          ? new Date(thread.finishTime.replace(" ", "T")).getTime()
          : null,
      // 보낸 사람(userIdx)이 상대가 아니면 내 메시지. 실시간 구간처럼 userIdx가 없으면 서버 값(광고주 true)을 씀.
      // ponytail: 이 API의 실시간 구간 방향은 stage 실데이터로 확인 전.
      messages: transformInquiryMessagesToViewModels(
        thread?.messages ?? [],
        (message) =>
          message.userIdx === null
            ? message.isUserMessage
            : message.userIdx !== threadUserIdx,
      ),
    };
  } catch (error) {
    if (isApiError(error) && error.status === 404)
      return { messages: [], isRealtime: false, realtimeFinishedAt: null };
    throw error;
  }
}

/** 구매자·크리에이터 문의 대화. 둘 다 항상 캠페인이 있음(Swagger). */
export function usePurchaserConversation(inquiry: BuyerInquiryViewModel) {
  const { threadUserIdx, campaignIdx, source, inquiryIdx } = inquiry;
  const { data, isLoading, error, mutate } = useSWR(
    threadUserIdx === null || campaignIdx === null
      ? null
      : [`${source}-messages`, threadUserIdx, campaignIdx, inquiryIdx],
    () => fetchThreadConversation(threadUserIdx!, campaignIdx!, inquiryIdx),
    // 열어 둔 사이에 온 메시지는 탭으로 돌아올 때 다시 받아 보여 줌(앱 전체 기본은 꺼져 있음).
    { revalidateOnFocus: true },
  );
  /** 삭제 응답으로 그 메시지만 삭제 표시로 바꿈(다시 받지 않음). */
  const markDeleted = (deleted: DeletedInquiryMessage) =>
    mutate(
      (current) =>
        current && {
          ...current,
          messages: applyDeletedMessage(current.messages, deleted),
        },
      { revalidate: false },
    );
  return {
    messages: data?.messages,
    /** 이 문의의 스레드가 실시간 상담 중인지. 대화를 받기 전에는 false. */
    isRealtime: data?.isRealtime ?? false,
    /** 끝난 실시간 스레드의 종료 시각(ms). 대화를 받기 전이나 끝나지 않았으면 null. */
    realtimeFinishedAt: data?.realtimeFinishedAt ?? null,
    /** 답장을 보낼 스레드: 목록 행 번호(= 스레드 번호). 끝난 스레드면 서버가 같은 스레드를 다시 열음. */
    threadIdx: inquiryIdx,
    isLoading,
    isError: Boolean(error),
    mutate,
    markDeleted,
  };
}

/**
 * 상품·캠페인 Q&A 상세(`POST /v3/help/qna`). 목록 행의 `inquiryIdx`를 넘겨 그 문의 1건(+답변)만 받고 읽음 처리도 그 문의만
 * 됨(백엔드 확정 2026-11-05). userIdx+campaignIdx만 보내면 같은 사용자·캠페인의 문의가 전부 합쳐져 내려오고 전부 읽음 처리됨.
 */
export async function fetchQnaDetail(inquiryIdx: number) {
  const response = await serverApiV3.post("/help/qna", { inquiryIdx });
  return transformQnaListToViewModel(
    ensureSucceeded(qnaDetailListSchema.parse(response)),
  );
}

export function useQnaDetail(inquiry: BuyerInquiryViewModel) {
  const { inquiryIdx } = inquiry;
  const { data, isLoading, error, mutate } = useSWR(
    ["qna-detail", inquiryIdx],
    () => fetchQnaDetail(inquiryIdx),
    { revalidateOnFocus: true },
  );
  /** 답변 삭제 응답으로 그 답변만 삭제 표시로 바꿈(다시 받지 않음). */
  const markReplyDeleted = (deleted: QnaReplyInfo) =>
    mutate((current) => current && applyDeletedQnaReply(current, deleted), {
      revalidate: false,
    });
  return {
    items: data,
    isLoading,
    isError: Boolean(error),
    mutate,
    markReplyDeleted,
  };
}

/**
 * Q&A 답변 등록(`POST /v3/help/reply`). 실패는 HTTP 상태 코드로 옴: 404 문의 없음, 409 이미 답변이 있음.
 * 상태 코드는 `ApiError.status`로 구분함.
 */
export async function createQnaReply(inquiryIdx: number, body: string) {
  const response = await serverApiV3.post("/help/reply", { inquiryIdx, body });
  ensureSucceeded(replyResultSchema.parse(response));
}

/** Q&A 답변 수정(`PUT /v3/help/reply`). 구매자가 이미 읽은 답변은 409. */
export async function editQnaReply(replyIdx: number, body: string) {
  const response = await serverApiV3.put("/help/reply", { replyIdx, body });
  ensureSucceeded(simpleResultSchema.parse(response));
}

/** 보낸 메시지 수정(`PUT /v3/help/thread/message`). 본인 메시지만, 상대가 읽기 전에만 가능(읽었으면 409, 남의 메시지는 403, 없으면 404) */
export async function editInquiryMessage(messageIdx: number, body: string) {
  const response = await serverApiV3.put("/help/thread/message", {
    messageIdx,
    body,
  });
  ensureSucceeded(simpleResultSchema.parse(response));
}

/**
 * 보낸 메시지 삭제(`DELETE /v3/help/thread/message/{messageIdx}`). 수정과 같은 조건·오류 코드. 2026-11-17부터 소프트삭제라 삭제된
 * 메시지(본문 "삭제된 메시지입니다", 첨부 정보 null)를 그대로 돌려줌 → 호출한 쪽이 대화를 다시 받지 않고 그 자리만 바꿈.
 * 예전 `{ result }`만 오는 응답이면 null이고, 이때는 대화를 다시 받아야 함.
 */
export async function deleteInquiryMessage(
  messageIdx: number,
): Promise<DeletedInquiryMessage | null> {
  const response = await serverApiV3.delete(
    `/help/thread/message/${messageIdx}`,
  );
  const deleted = deletedInquiryMessageSchema.safeParse(response);
  if (deleted.success) return deleted.data;
  ensureSucceeded(simpleResultSchema.parse(response));
  return null;
}

/**
 * Q&A 답변 삭제(`DELETE /v3/help/reply/{replyIdx}`). 구매자가 이미 읽은 답변은 409. 소프트삭제라 삭제된 답변을 그대로
 * 돌려주고, 예전 `{ result }`만 오는 응답이면 null(상세를 다시 받아야 함).
 */
export async function deleteQnaReply(
  replyIdx: number,
): Promise<QnaReplyInfo | null> {
  const response = await serverApiV3.delete(`/help/reply/${replyIdx}`);
  const deleted = qnaReplyInfoSchema.safeParse(response);
  if (deleted.success && deleted.data.replyIdx != null) return deleted.data;
  ensureSucceeded(simpleResultSchema.parse(response));
  return null;
}
