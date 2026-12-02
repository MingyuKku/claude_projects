import { useRepresentativePostings } from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { SnsPostCard } from "@/shared/components/cards";
import { EmptyState } from "@/shared/components/empty-state";
import {
  InfiniteScrollSentinel,
  LoadMoreSpinner,
} from "@/shared/components/infinite-list";
import { Inform } from "@/shared/components/inform";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import type { CampaignPlatform } from "@/entities/campaign";
import type { RepresentativePosting } from "@/entities/campaign-progress";
import type { SnsPlatform } from "@/shared/components/cards";

// 이미지가 없는 게시물은 공용 카드의 회색 바탕만 보임.
const BLANK_IMAGE =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// ponytail: 페이스북은 공용 SNS 카드에 모양이 없어 인스타그램 모양으로 그림. 카드에 페이스북이 생기면 바꿈.
const SNS_CARD_PLATFORMS: Record<CampaignPlatform, SnsPlatform> = {
  INSTAGRAM: "instagram",
  REELS: "instagram",
  FACEBOOK: "instagram",
  NAVER_BLOG: "naver",
  YOUTUBE: "youtube",
  SHORTS: "youtube",
  TIKTOK: "tiktok",
  X: "x",
};

/** 시안 게시일 "2024. 05. 12". */
function formatPostedDate(value: string | null) {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}. ${match[2]}. ${match[3]}` : "-";
}

function formatMetric(value: number | null) {
  return value === null ? "-" : formatNumber(value);
}

interface ResultPostingsProps {
  campaignIdx: number;
  /** 캠페인 등록 플랫폼(안내 문구·카드 모양). */
  platform: CampaignPlatform | null;
}

/** 대표 포스팅 탭: 대상 플랫폼 안내 + SNS 카드(PC 4열·TAB 2열·MO 1열), 스크롤로 이어 읽음. */
export function ResultPostings({ campaignIdx, platform }: ResultPostingsProps) {
  const { t } = useTranslation("features/view-campaign-result");
  const { t: tCommon } = useTranslation();
  const postings = useRepresentativePostings(campaignIdx);
  const cardPlatform = platform ? SNS_CARD_PLATFORMS[platform] : "instagram";
  const hasHeaderButton = cardPlatform === "instagram";

  const openPosting = (posting: RepresentativePosting) => {
    if (posting.postingUrl)
      window.open(posting.postingUrl, "_blank", "noopener,noreferrer");
  };

  const notice = platform && (
    <Inform
      variant="line"
      items={[
        {
          id: "platform",
          text: t("postings.platform", {
            platform: t(`platform.${platform}`),
          }),
        },
      ]}
    />
  );

  if (postings.isError) {
    return (
      <>
        {notice}
        <LoadError onClickRetry={() => void postings.reload()} />
      </>
    );
  }
  if (!postings.hasData) {
    return (
      <>
        {notice}
        <SkeletonGroup className="grid grid-cols-1 gap-5 tablet:grid-cols-2 tablet:gap-3 desktop:grid-cols-4 desktop:gap-5">
          <Skeleton className="h-110 rounded-md" />
          <Skeleton className="hidden h-90 rounded-md tablet:block desktop:h-110" />
        </SkeletonGroup>
      </>
    );
  }
  if (postings.records.length === 0) {
    return (
      <>
        {notice}
        <EmptyState
          type="no-list"
          title={t("postings.empty")}
          className="py-20"
        />
      </>
    );
  }
  return (
    <>
      {notice}
      <ul className="grid grid-cols-1 gap-5 tablet:grid-cols-2 tablet:gap-3 desktop:grid-cols-4 desktop:gap-5">
        {postings.records.map((posting) => (
          <li key={posting.key} className="relative flex">
            <SnsPostCard
              // 시안 카드 높이: TAB 360(이미지 200), PC·MO 440.
              className="w-full tablet:h-90 desktop:h-110"
              platform={cardPlatform}
              author={posting.handle}
              text={
                posting.content && (
                  <span className="line-clamp-2">{posting.content}</span>
                )
              }
              imageSrc={posting.thumbnailUrl ?? BLANK_IMAGE}
              imageAlt=""
              isVideo={posting.isVideo}
              metrics={{
                likes: formatMetric(posting.likeCount),
                comments: formatMetric(posting.commentCount),
              }}
              date={formatPostedDate(posting.postedAt)}
              // 인스타그램 카드만 머리글 버튼 자리가 있어 거기서 엶(시안).
              menuLabel={
                hasHeaderButton && posting.postingUrl
                  ? t("postings.open", { name: posting.handle })
                  : undefined
              }
              onClickMenu={() => openPosting(posting)}
            />
            {!hasHeaderButton && posting.postingUrl && (
              // 머리글이 없는 카드는 카드 전체를 눌러 엶(크리에이터 상세 피드와 같음).
              <button
                type="button"
                aria-label={t("postings.open", { name: posting.handle })}
                className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => openPosting(posting)}
              />
            )}
          </li>
        ))}
      </ul>
      {postings.isLoadingMore && <LoadMoreSpinner />}
      {postings.isLoadMoreError && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => void postings.reload()}>
            {tCommon("action.retry")}
          </Button>
        </div>
      )}
      {postings.hasMore && !postings.isLoadMoreError && (
        <InfiniteScrollSentinel
          key={postings.records.length}
          onReach={postings.loadMore}
        />
      )}
    </>
  );
}
