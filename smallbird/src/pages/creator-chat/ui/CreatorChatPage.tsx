import {
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router";

import { getCampaignProgressPath } from "@/entities/campaign";
import { getMatchingPaymentSearch } from "@/features/campaign-matching";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import {
  CreatorChatPanels,
  CreatorChatWorkspace,
  KEYWORD_PARAM,
  useCreatorChatCampaigns,
  useCreatorChatFilters,
  useCreatorChats,
} from "@/widgets/creator-chat-workspace";

import type { SessionViewModel } from "@/entities/session";

export function CreatorChatPage() {
  const { t } = useTranslation("pages/creator-chat");
  const { proposalIdx } = useParams();
  const session = useOutletContext<SessionViewModel>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const { filters } = useCreatorChatFilters();
  const campaigns = useCreatorChatCampaigns();
  const { chats, isLoading, isError, mutate } = useCreatorChats(
    searchParams.get(KEYWORD_PARAM) ?? "",
    filters,
  );
  // PC만 고르지 않고 들어오면 첫 채팅방을 열고, TAB·MO는 목록만 보임(고객센터 문의와 같음).
  const isListOnly = proposalIdx === undefined && !isDesktop;
  const selected = isListOnly
    ? undefined
    : proposalIdx === undefined
      ? chats?.[0]
      : chats?.find((chat) => chat.key === proposalIdx);

  return (
    <>
      <title>{t("title")}</title>
      <CreatorChatWorkspace
        chats={chats}
        campaigns={campaigns}
        isLoading={isLoading}
        isError={isError}
        onClickRetry={() => void mutate()}
        selectedKey={selected?.key}
        // 주소의 채팅방이 목록에 없거나(100건 밖·검색어로 걸러짐) 목록을 못 받으면 TAB·MO는 목록(오류·다시 시도)을 보임.
        isPanelOpen={proposalIdx !== undefined && selected !== undefined}
      >
        {selected && (
          <CreatorChatPanels
            chat={selected}
            myAvatarSrc={session.profileImageUrl ?? undefined}
            onChanged={() => void mutate()}
            onPayNow={() =>
              void navigate({
                pathname: getCampaignProgressPath(
                  selected.campaignIdx,
                  "matching",
                ),
                search: getMatchingPaymentSearch(
                  [selected.proposal.proposalIdx],
                  { isFromChat: true },
                ),
              })
            }
          />
        )}
      </CreatorChatWorkspace>
    </>
  );
}
