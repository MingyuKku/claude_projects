import { LoadError, useCreatorFollowerMix } from "@/entities/creator";
import { ChartBubble } from "@/shared/components/charts";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { formatNumber, useLanguage, useTranslation } from "@/shared/i18n";
import { getCountryFlagUrl } from "@/shared/lib";
import { Skeleton } from "@/shared/ui/skeleton";

import {
  fitFollowerMixName,
  getBubbleSize,
  getFollowerMixBubbles,
  getFollowerMixName,
} from "../lib/follower-mix";
import { MetricCard, MetricEmpty } from "./MetricCard";

import type { CreatorFollowerMix, CreatorTarget } from "@/entities/creator";
import type { ChartBubbleSize } from "@/shared/components/charts";

const ETC_ID = "etc";

interface FollowerMixCardProps {
  target: CreatorTarget;
}

export function FollowerMixCard({ target }: FollowerMixCardProps) {
  const { t } = useTranslation("widgets/creator-detail");
  const { followerMix, isLoading, isError, reload } =
    useCreatorFollowerMix(target);
  const isEmpty = !isLoading && !isError && !followerMix;

  return (
    <MetricCard title={t("metrics.title.followerMix")}>
      {isLoading && !isError && (
        <SkeletonGroup className="flex flex-1 items-center justify-center">
          <Skeleton className="size-36 rounded-full" />
        </SkeletonGroup>
      )}
      {isError && <LoadError onClickRetry={() => void reload()} />}
      {isEmpty && <MetricEmpty />}
      {followerMix && <FollowerMixChart followerMix={followerMix} />}
    </MetricCard>
  );
}

function FollowerMixChart({
  followerMix,
}: {
  followerMix: CreatorFollowerMix;
}) {
  const { t } = useTranslation("widgets/creator-detail");
  const language = useLanguage();
  const { keyType, basis, items } = followerMix;

  function getBubble(code: string | null, size: ChartBubbleSize) {
    if (code === null) return { label: t("metrics.followerMix.etc") };
    // 가장 작은 버블은 국기를 숨김(시안).
    const flagUrl =
      keyType === "country" && size !== "xxs" ? getCountryFlagUrl(code) : null;
    const label = fitFollowerMixName(
      getFollowerMixName(code, keyType, language),
      code,
      size,
    );
    const icon = flagUrl && (
      <img src={flagUrl} alt="" className="h-2.5 w-auto" />
    );
    return { label, icon };
  }

  const bubbles = getFollowerMixBubbles(items).map(({ code, ratio }, rank) => ({
    id: code ?? ETC_ID,
    ...getBubble(code, getBubbleSize(rank)),
    value: formatNumber(ratio / 100, {
      style: "percent",
      maximumFractionDigits: 1,
    }),
    size: getBubbleSize(rank),
  }));
  const captions = {
    followerCountry: t("metrics.followerMix.basis.followerCountry"),
    subscriberCountry: t("metrics.followerMix.basis.subscriberCountry"),
    viewerCountry: t("metrics.followerMix.basis.viewerCountry"),
    followerLanguage: t("metrics.followerMix.basis.followerLanguage"),
  };

  return (
    <>
      <div className="flex min-h-36 flex-1 items-center justify-center">
        <ChartBubble items={bubbles} />
      </div>
      <p className="ds-text-xs-4-normal text-muted-foreground">
        {captions[basis]}
      </p>
    </>
  );
}
