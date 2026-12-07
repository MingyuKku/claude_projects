import { useTranslation } from "@/shared/i18n";
import { EMPTY_VALUE } from "@/shared/lib";

import { useCreatorLabels } from "../api/use-creator-labels";
import { formatGroupBuyCount } from "../lib/format-metrics";
import { useCreatorMetricTexts } from "../lib/use-creator-metric-texts";
import { useCreatorTerms } from "../lib/use-creator-terms";
import { CreatorPlatform } from "./CreatorPlatform";
import { TruncatedText } from "./TruncatedText";

import type { SearchSortKey } from "../model/search-query";
import type { CreatorViewModel, MatchingPlatformCode } from "../model/types";
import type { ReactNode } from "react";

/** 체크박스·프로필·버튼 사이에 놓이는 표 칸. */
export interface CreatorColumn {
  id: string;
  header: string;
  /** 머리글 칸(최소 폭). */
  className?: string;
  cellClassName?: string;
  /** 있으면 검색 표에서 머리글로 정렬함. */
  sortKey?: SearchSortKey;
  render: (creator: CreatorViewModel) => ReactNode;
}

/** `desktop`은 PC 표, `tablet`은 TAB 한 줄 표(검색·관리 같음). */
export type CreatorColumnLayout = "desktop" | "tablet";

const SUBSCRIBER_PLATFORMS: ReadonlySet<MatchingPlatformCode> = new Set([
  "youtube",
  "naver",
  "tiktok",
]);

/** 공구형 캠페인 탐색 PC 표의 플랫폼별 가운데 세 칸. */
export type GroupBuyMetricSet = "social" | "video" | "blog";

const GROUP_BUY_METRICS = {
  social: ["followerCount", "avgCommentCount", "avgLikeCount"],
  video: ["subscriberCount", "avgViewCount", "avgCommentCount"],
  blog: ["subscriberCount", "avgDailyVisitCount", "avgCommentCount"],
} as const;

type GroupBuyMetric = (typeof GROUP_BUY_METRICS)[GroupBuyMetricSet][number];

const GROUP_BUY_METRIC_VALUES: Record<
  GroupBuyMetric,
  (creator: CreatorViewModel) => number | null
> = {
  followerCount: (creator) => creator.followerCount,
  subscriberCount: (creator) => creator.followerCount,
  avgViewCount: (creator) => creator.avgViewCount,
  avgCommentCount: (creator) => creator.avgCommentCount,
  avgDailyVisitCount: (creator) => creator.avgDailyVisitCount,
  // 목록 응답에 평균 좋아요 수가 없음.
  avgLikeCount: () => null,
};

// 칸은 시안 폭으로 두고 머리글이 길면 말줄임함(남는 폭은 크리에이터 칸이 가짐).
const COLUMN_CLASS_NAMES = {
  platform: "max-w-0 min-w-21.75",
  category: "max-w-0 min-w-28",
  brandIndex: "max-w-0 min-w-28.5",
  metric: "max-w-0 min-w-25.5",
  tabletMetric: "max-w-0 min-w-28",
  groupBuy: {
    platform: "max-w-0 min-w-17.25",
    index: "max-w-0 min-w-21",
    metric: "max-w-0 min-w-24",
    // 정렬 아이콘이 들어가는 칸은 글자가 잘리지 않게 시안보다 넓힘.
    sortableMetric: "max-w-0 min-w-25.5",
    cost: "max-w-0 min-w-27.5",
    videoCost: "max-w-0 min-w-30",
  },
};

const GROUP_BUY_WIDE_METRICS: Partial<Record<GroupBuyMetric, string>> = {
  avgLikeCount: "max-w-0 min-w-28",
  avgDailyVisitCount: "max-w-0 min-w-31",
};

export function useCreatorColumns(
  layout: CreatorColumnLayout,
  platformCode?: MatchingPlatformCode,
  groupBuyMetrics?: GroupBuyMetricSet,
): CreatorColumn[] {
  const { t } = useTranslation("entities/creator");
  const { term } = useCreatorTerms();
  const { findPlatform, findCreatorCategoryNames } = useCreatorLabels();
  const getMetricTexts = useCreatorMetricTexts();
  const isTablet = layout === "tablet";

  const platform: CreatorColumn = {
    id: "platform",
    sortKey: "PLATFORM",
    header: term("platform"),
    className: COLUMN_CLASS_NAMES.platform,
    render: (creator) => (
      <div className="flex items-center">
        <CreatorPlatform platform={findPlatform(creator.platformIdx)} />
      </div>
    ),
  };
  const brandIndex: CreatorColumn = {
    id: "brandIndex",
    sortKey: "BRAND_INDEX",
    header: t("column.brandIndex"),
    className: isTablet
      ? COLUMN_CLASS_NAMES.tabletMetric
      : COLUMN_CLASS_NAMES.brandIndex,
    render: (creator) => getMetricTexts(creator).brandIndex,
  };
  const groupBuyIndex: CreatorColumn = {
    id: "groupBuyIndex",
    sortKey: "GROUP_BUY_INDEX",
    header: t("column.groupBuyIndex"),
    className: isTablet
      ? COLUMN_CLASS_NAMES.tabletMetric
      : COLUMN_CLASS_NAMES.metric,
    render: (creator) => getMetricTexts(creator).groupBuyIndex,
  };

  if (isTablet) return [platform, brandIndex, groupBuyIndex];

  const category: CreatorColumn = {
    id: "category",
    sortKey: "CATEGORY",
    header: term("category"),
    className: COLUMN_CLASS_NAMES.category,
    cellClassName: "max-w-0",
    // 속한 카테고리를 모두 잇고 칸을 넘으면 말줄임(사용자 12-01), 호버하면 전체를 툴팁으로(시안 15348:81334).
    render: (creator) => {
      const text = findCreatorCategoryNames(creator).join(", ");
      if (!text) return EMPTY_VALUE;
      return (
        <TruncatedText text={text}>
          <span className="block truncate">{text}</span>
        </TruncatedText>
      );
    },
  };
  const expectedCost: CreatorColumn = {
    id: "expectedCost",
    sortKey: "EXPECTED_COST",
    header: t("column.predictedCost"),
    className: COLUMN_CLASS_NAMES.metric,
    render: (creator) => getMetricTexts(creator).expectedCost,
  };
  // 희망비용은 목록 응답에 아직 없어 항상 -.
  const desiredCost: CreatorColumn = {
    id: "desiredCost",
    sortKey: "DESIRED_COST",
    header: t("column.desiredCost"),
    className: COLUMN_CLASS_NAMES.metric,
    render: () => EMPTY_VALUE,
  };

  if (groupBuyMetrics) {
    const widths = COLUMN_CLASS_NAMES.groupBuy;
    const costWidth =
      groupBuyMetrics === "video" ? widths.videoCost : widths.cost;
    return [
      { ...platform, className: widths.platform },
      category,
      { ...groupBuyIndex, className: widths.index },
      ...GROUP_BUY_METRICS[groupBuyMetrics].map(
        (metric, index): CreatorColumn => ({
          // 첫 칸은 팔로워(구독자) 수라 정렬할 수 있음.
          id: index === 0 ? "followers" : metric,
          sortKey: index === 0 ? "FOLLOWER" : undefined,
          header: term(metric),
          className:
            index === 0
              ? widths.sortableMetric
              : (GROUP_BUY_WIDE_METRICS[metric] ?? widths.metric),
          render: (creator) =>
            formatGroupBuyCount(GROUP_BUY_METRIC_VALUES[metric](creator)),
        }),
      ),
      { ...expectedCost, header: term("expectedCost"), className: costWidth },
      { ...desiredCost, className: costWidth },
    ];
  }

  // 통합지수 도입 전에는 플랫폼을 골라도 칸이 같고 팔로워 칸 이름만 바뀜.
  return [
    platform,
    category,
    brandIndex,
    groupBuyIndex,
    {
      id: "followers",
      sortKey: "FOLLOWER",
      header:
        platformCode && SUBSCRIBER_PLATFORMS.has(platformCode)
          ? term("subscriberCount")
          : term("followerCount"),
      className: COLUMN_CLASS_NAMES.metric,
      render: (creator) => getMetricTexts(creator).followers,
    },
    expectedCost,
    desiredCost,
  ];
}
