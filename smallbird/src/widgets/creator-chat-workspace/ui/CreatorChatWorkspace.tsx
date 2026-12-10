import { LoaderCircle } from "lucide-react";
import { generatePath, useNavigate, useSearchParams } from "react-router";

import { ChatListItem, ChatListPanel } from "@/shared/components/chat-list";
import { EmptyState } from "@/shared/components/empty-state";
import { SearchInput } from "@/shared/components/search-input";
import { ROUTES } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { formatListDate } from "../lib/format";
import {
  KEYWORD_PARAM,
  STATUS_BADGE_CLASS_NAME,
  STATUS_BADGE_VARIANT,
} from "../model/constants";
import { useCreatorChatFilters } from "../model/use-creator-chat-filters";
import { CreatorChatFilterChips } from "./CreatorChatFilterChips";
import { CreatorChatFilterDialog } from "./CreatorChatFilterDialog";

import type { CreatorChatCampaign, CreatorChatViewModel } from "../model/types";
import type { FormEvent, ReactNode } from "react";

interface CreatorChatWorkspaceProps {
  chats: CreatorChatViewModel[] | undefined;
  /** 필터 선택지. 채팅이 있는 캠페인(서버가 줌). */
  campaigns: CreatorChatCampaign[];
  isLoading: boolean;
  isError: boolean;
  onClickRetry: () => void;
  selectedKey?: string;
  /** TAB·MO에서 목록 대신 채팅방을 보여 줄지. PC는 항상 둘 다 보임. */
  isPanelOpen: boolean;
  /** 열린 채팅방(대화·크리에이터 정보) 또는 빈 안내. */
  children: ReactNode;
}

/** 채팅 목록과 채팅방. PC는 나란히, TAB·MO는 한 번에 하나(목록 ↔ 채팅방). */
export function CreatorChatWorkspace({
  chats,
  campaigns,
  isLoading,
  isError,
  onClickRetry,
  selectedKey,
  isPanelOpen,
  children,
}: CreatorChatWorkspaceProps) {
  const { t } = useTranslation("widgets/creator-chat-workspace");
  const { t: tCommon } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get(KEYWORD_PARAM) ?? "";
  const { filters, applyFilters } = useCreatorChatFilters();
  const hasFilter =
    filters.stage !== undefined || filters.campaignIdx !== undefined;
  const hasItems = Boolean(chats?.length);
  const isEmptyList = !isLoading && !isError && !hasItems;

  // 검색은 Enter로 적용함(입력할 때마다 요청하지 않음). 비우고 Enter를 누르면 검색을 풂.
  function handleSubmitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(
      new FormData(event.currentTarget).get(KEYWORD_PARAM) ?? "",
    ).trim();
    setSearchParams(
      (params) => {
        if (value) params.set(KEYWORD_PARAM, value);
        else params.delete(KEYWORD_PARAM);
        return params;
      },
      { replace: true },
    );
  }

  function renderListBody() {
    if (isLoading) {
      return (
        <LoaderCircle
          role="status"
          aria-label={tCommon("status.loading")}
          className="size-6 animate-spin text-muted-foreground"
        />
      );
    }
    if (isError) {
      return (
        <EmptyState
          type="no-list"
          title={t("loadError")}
          action={
            <Button variant="outline" size="sm" onClick={onClickRetry}>
              {tCommon("action.retry")}
            </Button>
          }
        />
      );
    }
    return (
      <EmptyState
        type={keyword || hasFilter ? "no-search" : "no-message"}
        title={t("empty")}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 gap-5">
      <ChatListPanel
        title={t("listTitle")}
        search={
          <>
            <form
              role="search"
              key={keyword}
              onSubmit={handleSubmitSearch}
              className="flex min-w-0 flex-1"
            >
              <SearchInput
                variant="filled"
                name={KEYWORD_PARAM}
                defaultValue={keyword}
                aria-label={t("searchPlaceholder")}
                placeholder={t("searchPlaceholder")}
                className="min-w-0 flex-1"
              />
            </form>
            <CreatorChatFilterDialog
              value={filters}
              campaigns={campaigns}
              onApply={applyFilters}
            />
          </>
        }
        filters={
          hasFilter ? (
            <CreatorChatFilterChips
              filters={filters}
              campaigns={campaigns}
              onRemoveStage={() =>
                applyFilters({ ...filters, stage: undefined })
              }
              onRemoveCampaign={() =>
                applyFilters({ ...filters, campaignIdx: undefined })
              }
            />
          ) : undefined
        }
        isEmpty={!hasItems}
        empty={renderListBody()}
        className={cn(
          "min-h-0 flex-1 rounded-none border-0 tablet:rounded-lg tablet:border desktop:w-94 desktop:flex-none",
          isPanelOpen && "hidden desktop:flex",
        )}
      >
        {chats?.map((chat) => (
          <ChatListItem
            key={chat.key}
            badges={[
              {
                label: chat.status ? t(`status.${chat.status}`) : chat.rawStage,
                variant: chat.status
                  ? STATUS_BADGE_VARIANT[chat.status]
                  : "gray",
                className: chat.status
                  ? STATUS_BADGE_CLASS_NAME[chat.status]
                  : undefined,
              },
            ]}
            date={chat.lastMessageAt ? formatListDate(chat.lastMessageAt) : ""}
            titlePrefix={chat.brandName ?? undefined}
            title={t("card.title", { campaignName: chat.campaignName ?? "" })}
            caption={`@${chat.proposal.nickname ?? chat.proposal.handle}`}
            hasAlert={chat.hasUnread}
            alertLabel={t("card.unread")}
            highlight={keyword}
            isSelected={chat.key === selectedKey}
            onClickItem={() =>
              void navigate({
                pathname: generatePath(ROUTES.creatorChatRoom, {
                  proposalIdx: chat.key,
                }),
                search: searchParams.toString(),
              })
            }
          />
        ))}
      </ChatListPanel>

      <section
        aria-label={t("conversation")}
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col bg-background",
          isPanelOpen ? "flex" : "hidden desktop:flex",
          isEmptyList && "desktop:hidden",
        )}
      >
        {children}
      </section>
    </div>
  );
}
