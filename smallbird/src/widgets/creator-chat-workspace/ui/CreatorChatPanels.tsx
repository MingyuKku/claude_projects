import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import { useSWRConfig } from "swr";

import { CreatorInfoPanel } from "@/features/campaign-matching";
import { FullTextHint } from "@/shared/components/full-text-hint";
import { ROUTES } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { ScrollArea } from "@/shared/ui/scroll-area";

import { isCreatorMessagesKey } from "../api/creator-chat-api";
import {
  STATUS_BADGE_CLASS_NAME,
  STATUS_BADGE_VARIANT,
} from "../model/constants";
import { CreatorChatComposer } from "./CreatorChatComposer";
import { CreatorChatConversation } from "./CreatorChatConversation";

import type { CreatorChatViewModel } from "../model/types";

// Radix 스크롤 영역은 안쪽을 display:table로 감싸 내용 폭만큼 늘어나므로 block으로 두고, 빈 화면 가운데 정렬을 위해 높이를 채움.
const SCROLL_VIEWPORT_FIX =
  "[&_[data-slot=scroll-area-viewport]>div]:block! [&_[data-slot=scroll-area-viewport]>div]:h-full";

interface CreatorChatPanelsProps {
  chat: CreatorChatViewModel;
  myAvatarSrc?: string;
  /** 수락·거절·다시 제안·전송 뒤 목록을 다시 받음. */
  onChanged: () => void;
  /** 수락 뒤 "지금 결제하기". */
  onPayNow: () => void;
}

/** 채팅방 대화(머리글·대화·입력창)와 크리에이터 정보. PC는 나란히, TAB·MO는 `?panel=detail`로 정보만 보임. */
export function CreatorChatPanels({
  chat,
  myAvatarSrc,
  onChanged,
  onPayNow,
}: CreatorChatPanelsProps) {
  const { t } = useTranslation("widgets/creator-chat-workspace");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { mutate } = useSWRConfig();
  const isDetail = searchParams.get("panel") === "detail";
  const { proposal } = chat;
  // 자유 채팅은 결제가 끝난 뒤(캠페인 진행 중·원고 컨펌)만 열림.
  const isChatOpen =
    chat.status === "inProgress" || chat.status === "contentConfirm";

  function setPanel(value: "detail" | null) {
    setSearchParams((params) => {
      if (value) params.set("panel", value);
      else params.delete("panel");
      return params;
    });
  }

  function goToList() {
    const params = new URLSearchParams(searchParams);
    params.delete("panel");
    void navigate({ pathname: ROUTES.creatorChat, search: params.toString() });
  }

  function handleSent() {
    void mutate(isCreatorMessagesKey);
    onChanged();
  }

  const statusLabel = chat.status ? t(`status.${chat.status}`) : chat.rawStage;
  // 제안·협상 중에는 크리에이터, 매칭 뒤에는 캠페인 문의로 머리글을 씀.
  const title =
    chat.status === "negotiation" || chat.status === null ? (
      <>
        <Avatar size="md">
          {proposal.profileImageUrl && (
            <AvatarImage src={proposal.profileImageUrl} alt="" />
          )}
          <AvatarPlaceholder />
        </Avatar>
        <FullTextHint
          text={proposal.nickname ?? proposal.handle}
          overflow="ellipsis"
          className="min-w-0 flex-1 text-base leading-none font-semibold"
          textClassName="-my-0.5 py-0.5"
        />
      </>
    ) : (
      <FullTextHint
        text={t("card.title", { campaignName: chat.campaignName ?? "" })}
        overflow="ellipsis"
        className="min-w-0 flex-1 text-base leading-none font-semibold"
        textClassName="-my-0.5 py-0.5"
      />
    );

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 tablet:gap-5">
      <section
        aria-label={t("conversation")}
        className={cn(
          "min-w-0 flex-1 flex-col tablet:overflow-hidden tablet:rounded-lg tablet:border tablet:border-border tablet:in-data-[keyboard=open]:overflow-visible",
          isDetail ? "hidden tablet:flex" : "flex",
        )}
      >
        <header className="flex shrink-0 flex-col gap-2 border-b border-border px-4 pt-2 pb-3 tablet:h-15 tablet:flex-row tablet:items-center tablet:px-5 tablet:py-0">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Button
              variant="outline-foreground"
              size="icon-sm"
              className="tablet:mr-1 desktop:hidden"
              aria-label={t("backToList")}
              onClick={goToList}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Badge
              variant={chat.status ? STATUS_BADGE_VARIANT[chat.status] : "gray"}
              className={
                chat.status ? STATUS_BADGE_CLASS_NAME[chat.status] : undefined
              }
            >
              {statusLabel}
            </Badge>
            {title}
          </div>
          <Button
            variant="outline-foreground"
            size="sm"
            className="tablet:hidden"
            onClick={() => setPanel("detail")}
          >
            {t("detail")} <ChevronRight className="size-4" />
          </Button>
        </header>
        <ScrollArea
          type="auto"
          className={cn("min-h-0 flex-1 bg-muted", SCROLL_VIEWPORT_FIX)}
        >
          <div className="flex min-h-full flex-col p-4 tablet:p-5">
            <CreatorChatConversation
              key={chat.key}
              chat={chat}
              myAvatarSrc={myAvatarSrc}
              onChanged={onChanged}
              onPayNow={onPayNow}
            />
          </div>
        </ScrollArea>
        {isChatOpen && (
          // key로 채팅방마다 입력 중인 글·첨부를 분리함. 없으면 A에 쓰던 내용이 B로 잘못 갈 수 있음.
          <CreatorChatComposer
            key={chat.key}
            proposalIdx={proposal.proposalIdx}
            isRevision={chat.status === "contentConfirm"}
            onSent={handleSent}
          />
        )}
      </section>
      <section
        aria-label={t("detail")}
        className={cn(
          "min-h-0 flex-col tablet:w-69.25 tablet:flex-none",
          // 시안 MO(14104:219297): 본문 여백(앱 main) 안의 테두리 카드, 머리글에 뒤로 가기.
          isDetail ? "flex min-w-0 flex-1" : "hidden tablet:flex",
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border max-tablet:bg-background tablet:contents">
          {isDetail && (
            <header className="flex h-15 shrink-0 items-center gap-2 border-b border-border py-1.5 pr-2 pl-4 tablet:hidden">
              <Button
                variant="outline-foreground"
                size="icon-sm"
                aria-label={t("closeDetail")}
                onClick={() => setPanel(null)}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <h2 className="text-base leading-none font-semibold">
                {t("detail")}
              </h2>
            </header>
          )}
          <CreatorInfoPanel
            proposalIdx={proposal.proposalIdx}
            hasHeader
            isChat
            className="flex-1 max-tablet:rounded-none max-tablet:border-0 max-tablet:[&>header]:hidden"
          />
        </div>
      </section>
    </div>
  );
}
