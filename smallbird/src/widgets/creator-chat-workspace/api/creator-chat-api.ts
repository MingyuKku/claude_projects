import useSWR, { useSWRConfig } from "swr";

import { useBuyerAccountChanges } from "@/entities/inquiry";
import { isApiError, serverApiV3 } from "@/shared/api";

import {
  transformCreatorChatCampaignsToViewModels,
  transformCreatorChatsToViewModels,
  transformCreatorTimeline,
} from "../lib/transform";
import {
  creatorChatCampaignListSchema,
  creatorChatListSchema,
  creatorInquiryListSchema,
  creatorProposalListSchema,
  creatorTimelineSchema,
} from "../model/schema";

import type { CreatorChatViewModel } from "../model/types";
import type { CreatorChatFilters } from "../model/use-creator-chat-filters";

/**
 * 서버 최대치. ponytail: 채팅이 100건을 넘으면 넘는 채팅방은 목록에 안 보이고, 크리에이터 문의가 100건을 넘으면
 * 넘는 채팅방은 대화를 못 엶. 넘기 시작하면 끝까지 스크롤할 때 다음 쪽 받기(`hasMore`·`page`).
 */
const PAGE_LIMIT = 100;

/** 업로드 스토어가 첨부를 다 올린 뒤 다시 받는 대화 키와 같은 이름. */
const TIMELINE_KEY = "creator-messages";

/** 크리에이터 채팅 대화(SWR) 키인지. 보낸 뒤·Firestore 신호 때 열린 대화를 다시 받을 때 씀. */
export function isCreatorMessagesKey(key: unknown) {
  return Array.isArray(key) && key[0] === TIMELINE_KEY;
}

export async function fetchCreatorChats(
  keyword: string,
  { stage, campaignIdx }: CreatorChatFilters,
) {
  const [chats, proposals, inquiries] = await Promise.all([
    serverApiV3.get("/creator-chat", {
      params: {
        ...(keyword ? { keyword } : {}),
        ...(stage ? { stage } : {}),
        ...(campaignIdx ? { campaignIdx } : {}),
        pageSize: PAGE_LIMIT,
      },
    }),
    serverApiV3.get("/matching/influencer/proposal"),
    serverApiV3.get("/help/influencer-inquiry", {
      params: {
        sourceType: "INFLUENCER_QUESTION",
        offset: 0,
        limit: PAGE_LIMIT,
      },
    }),
  ]);
  return transformCreatorChatsToViewModels(
    creatorChatListSchema.parse(chats),
    creatorProposalListSchema.parse(proposals),
    creatorInquiryListSchema.parse(inquiries),
  );
}

/**
 * 크리에이터 채팅 목록. 크리에이터가 메시지를 보내거나 제안에 답하면 그 크리에이터 문의 계정 Firestore 문서가 바뀌므로
 * 목록의 크리에이터를 구독해 바뀌면 목록과 열린 대화를 다시 받음.
 */
export function useCreatorChats(
  keyword: string,
  { stage, campaignIdx }: CreatorChatFilters = {},
) {
  const { data, error, isLoading, mutate } = useSWR(
    ["creator-chats", keyword, stage, campaignIdx] as const,
    ([, value, selectedStage, selectedCampaignIdx]) =>
      fetchCreatorChats(value, {
        stage: selectedStage,
        campaignIdx: selectedCampaignIdx,
      }),
  );
  const { mutate: mutateGlobal } = useSWRConfig();
  useBuyerAccountChanges(
    (data ?? []).flatMap((chat) =>
      chat.creatorThreadUserIdx === null ? [] : [chat.creatorThreadUserIdx],
    ),
    () => {
      void mutate();
      void mutateGlobal(isCreatorMessagesKey);
    },
  );
  return { chats: data, isLoading, isError: Boolean(error), mutate };
}

async function fetchCreatorChatCampaigns() {
  const campaigns = await serverApiV3.get("/creator-chat/campaigns");
  return transformCreatorChatCampaignsToViewModels(
    creatorChatCampaignListSchema.parse(campaigns),
  );
}

/** 필터의 캠페인 선택지. 채팅이 하나라도 있는 캠페인만 옴. 못 받아도 목록은 그대로 보이므로 선택지만 비움. */
export function useCreatorChatCampaigns() {
  const { data } = useSWR("creator-chat-campaigns", fetchCreatorChatCampaigns);
  return data ?? [];
}

export async function fetchCreatorTimeline(
  campaignIdx: number,
  creatorThreadUserIdx: number,
) {
  try {
    const response = await serverApiV3.get(
      "/help/inquiry/influencer-campaign-timeline",
      {
        params: { campaignIdx, influencerThreadUserIdx: creatorThreadUserIdx },
      },
    );
    return transformCreatorTimeline(creatorTimelineSchema.parse(response));
  } catch (error) {
    // 대화가 아직 없는 채팅방.
    if (isApiError(error) && error.status === 404) return [];
    throw error;
  }
}

/** 열린 채팅방의 대화(제안 카드 포함). 크리에이터 문의 계정을 모르면 받지 않음. */
export function useCreatorTimeline(chat: CreatorChatViewModel) {
  const { campaignIdx, creatorThreadUserIdx } = chat;
  const { data, error, isLoading, mutate } = useSWR(
    creatorThreadUserIdx === null
      ? null
      : ([TIMELINE_KEY, campaignIdx, creatorThreadUserIdx] as const),
    ([, campaign, creator]) => fetchCreatorTimeline(campaign, creator),
  );
  return { items: data, isLoading, isError: Boolean(error), mutate };
}
