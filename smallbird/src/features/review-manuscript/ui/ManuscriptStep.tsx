import { useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";

import {
  isManuscriptStatus,
  MANUSCRIPT_STATUSES,
  useManuscripts,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import {
  ListEmptyState,
  ListPagination,
  resolveEmptyKind,
} from "@/shared/components/list-filter";
import {
  ProgressList,
  ProgressListToolbar,
  useProgressListParams,
} from "@/shared/components/progress-list";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import {
  SkeletonGroup,
  TableSkeleton,
} from "@/shared/components/skeleton-presets";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { detailDrawerWidth } from "../lib/drawer-width";
import { useAddonPaymentParam } from "../lib/use-addon-payment-param";
import {
  STATUS_QUERY,
  TAB_QUERY,
  TABLE_SKELETON_COLUMNS,
} from "../model/constants";
import { AddOnEmpty } from "./addon/AddOnEmpty";
import { ManuscriptAddonPaymentView } from "./addon/ManuscriptAddonPaymentView";
import { ManuscriptDetail } from "./detail/ManuscriptDetail";
import { ManuscriptDetailSheet } from "./ManuscriptDetailSheet";
import { ManuscriptMetrics } from "./ManuscriptMetrics";
import { ManuscriptMobileToolbar } from "./ManuscriptMobileToolbar";
import { useManuscriptColumns } from "./use-manuscript-columns";

import type { ManuscriptRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface ManuscriptStepProps {
  campaignIdx: number;
  campaignName: string;
  /** 대화의 내 메시지 이름. */
  myName: string;
  /** 종료된 캠페인: 조회만. */
  isReadOnly: boolean;
  /** 후속 처리 기간부터 부가서비스 신청(결제)을 막음(B-4). */
  isAddonClosed: boolean;
  /** 공구형이면 부가서비스 결제 동의 문구에 공구 수수료 안내를 넣음. */
  isGroupBuy: boolean;
  renderMobileHeader: (actions: ReactNode) => ReactNode;
  /** 크리에이터 정보 패널(매칭 상세와 같은 부품). */
  renderCreatorInfo: (
    proposalIdx: number,
    hasHeader: boolean,
    className?: string,
  ) => ReactNode;
  /** MO 서브 헤더(제목을 바꿀 때만 넘김). */
  renderMobileHeaderTitled: (title: string) => ReactNode;
  /** 빅버드 머니 충전 화면(다른 기능이라 페이지가 넘김). */
  renderCharge: (onClose: () => void, hasBackButton: boolean) => ReactNode;
}

// 캠페인 진행 5단계 원고 컨펌(스펙 campaign/progress §5): 목록·상세·부가서비스 결제(`?addon=1`). 원고 수정 편집기는 준비 중.
export function ManuscriptStep({
  campaignIdx,
  campaignName,
  myName,
  isReadOnly,
  isAddonClosed,
  isGroupBuy,
  renderMobileHeader,
  renderCreatorInfo,
  renderMobileHeaderTitled,
  renderCharge,
}: ManuscriptStepProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const layout = isDesktop ? "desktop" : isTabletUp ? "tablet" : "mobile";
  const params = useProgressListParams(isManuscriptStatus);
  const [searchParams, setSearchParams] = useSearchParams();
  const isListTab = searchParams.get(TAB_QUERY) === "list";
  const [isAddonPayment, setAddonPayment] = useAddonPaymentParam();
  const { list, error, mutate } = useManuscripts({
    campaignIdx,
    keyword: params.keyword,
    status: params.status ? STATUS_QUERY[params.status] : null,
    page: params.page,
    pageSize: params.pageSize,
  });
  const showComingSoon = () => toast(tCommon("status.comingSoon"));
  // 연 줄. 닫는 동안(드로어 애니메이션) 내용이 비지 않게 줄은 남기고 열림만 끔.
  const [opened, setOpened] = useState<ManuscriptRow | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  // PC 응대 메모가 열려 있으면 드로어를 넓힘(시안 810 → 918).
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isEditorDirty, setIsEditorDirty] = useState(false);
  const openedRow =
    opened &&
    (list?.rows.find((row) => row.userIdx === opened.userIdx) ?? opened);
  const detail = openedRow && (
    <ManuscriptDetail
      key={openedRow.userIdx}
      campaignIdx={campaignIdx}
      row={openedRow}
      campaignName={campaignName}
      myName={myName}
      isReadOnly={isReadOnly}
      layout={layout}
      renderCreatorInfo={renderCreatorInfo}
      onClose={() => setIsDetailOpen(false)}
      onMemoOpenChange={setIsMemoOpen}
      onEditorOpenChange={setIsEditorOpen}
      onEditorDirtyChange={setIsEditorDirty}
      onChanged={() => void mutate()}
    />
  );
  const isApplied = list?.isAddOnApplied ?? true;

  const columns = useManuscriptColumns();
  const statusOptions = MANUSCRIPT_STATUSES.map((status) => ({
    value: status,
    label: t(`status.${status}`),
  }));
  const refresh = () => {
    params.reset();
    void mutate();
  };

  const addOnEmpty = (
    <AddOnEmpty
      isDisabled={isAddonClosed}
      onClickPay={() => setAddonPayment(true)}
    />
  );
  const body =
    // 이전 목록을 남겨 두는 조회라, 조건을 바꾼 뒤 실패하면 이전 결과가 새 결과처럼 보이지 않게 오류를 보임.
    error ? (
      <LoadError onClickRetry={() => void mutate()} />
    ) : !list ? (
      <SkeletonGroup>
        {isDesktop ? (
          <TableSkeleton
            size="xs"
            rowCount={params.pageSize}
            columnClassNames={TABLE_SKELETON_COLUMNS}
          />
        ) : (
          <Skeleton className="h-75 rounded-lg" />
        )}
      </SkeletonGroup>
    ) : !isApplied ? (
      isDesktop ? (
        // PC 시안: 표 머리글은 그대로 두고 본문(442) 가운데 안내.
        <ProgressList
          rows={[]}
          getKey={(row) => row.userIdx}
          columns={columns}
          detailHeader={t("column.detail")}
          isDesktop
          label={t("list.label")}
          onOpenDetail={showComingSoon}
          profileClassName="w-89"
          detailClassName="w-25"
          emptyContent={
            <div className="flex h-110.5 items-center justify-center">
              {addOnEmpty}
            </div>
          }
        />
      ) : (
        // TAB 시안: 테두리 없이 남은 높이(392) 가운데. MO 시안은 없어 TAB과 같게 둠.
        <div className="flex min-h-98 items-center justify-center px-4 py-10">
          {addOnEmpty}
        </div>
      )
    ) : list.rows.length === 0 && params.page === 1 ? (
      <ListEmptyState
        kind={resolveEmptyKind(params.keyword, params.status !== null)}
        keyword={params.keyword}
        noneTitle={t("list.empty")}
      />
    ) : (
      <ProgressList
        rows={list.rows}
        getKey={(row) => row.userIdx}
        columns={columns}
        detailHeader={t("column.detail")}
        isDesktop={isDesktop}
        label={t("list.label")}
        onOpenDetail={(row) => {
          setOpened(row);
          setIsDetailOpen(true);
          setIsMemoOpen(false);
        }}
        profileClassName="w-89"
        detailClassName="w-25"
      />
    );
  const pagination = list && !error && isApplied && (
    <ListPagination
      page={params.page}
      totalPages={list.hasMore ? params.page + 1 : params.page}
      totalCount={(params.page - 1) * params.pageSize + list.rows.length}
      buildHref={params.buildPageHref}
      onChangePage={params.setPage}
    />
  );
  const counts = list?.isAddOnApplied && !error ? list.counts : null;

  if (isAddonPayment) {
    return (
      <ManuscriptAddonPaymentView
        campaignIdx={campaignIdx}
        isReadOnly={isAddonClosed}
        isGroupBuy={isGroupBuy}
        mobileHeader={renderMobileHeaderTitled(t("addOn.paymentTitle"))}
        renderCharge={renderCharge}
        // 결제하지 않고 돌아가도 다시 읽음(다른 곳에서 이미 신청했으면 409를 받은 뒤 미신청 화면이 남지 않게).
        onClose={() => {
          setAddonPayment(false);
          void mutate();
        }}
      />
    );
  }

  // TAB·MO 상세는 목록 자리를 덮는 전체 화면.
  if (detail && isDetailOpen && !isDesktop) {
    return <div className="flex min-h-0 flex-1 flex-col">{detail}</div>;
  }

  if (layout === "mobile") {
    const setTab = (next: string) =>
      setSearchParams((prev) => {
        const nextParams = new URLSearchParams(prev);
        if (next === "list") nextParams.set(TAB_QUERY, "list");
        else nextParams.delete(TAB_QUERY);
        return nextParams;
      });
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {renderMobileHeader(null)}
        <ScrollPanel
          className="flex-1"
          contentClassName="flex flex-col gap-5 px-5 pt-1 pb-5"
        >
          <Tabs value={isListTab ? "list" : "status"} onValueChange={setTab}>
            <TabsList variant="line" className="w-full justify-start">
              <TabsTrigger value="status" className="flex-none">
                {t("tab.status")}
              </TabsTrigger>
              <TabsTrigger value="list" className="flex-none">
                {t("tab.list")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          {isListTab ? (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-3">
                <ManuscriptMobileToolbar
                  params={params}
                  statuses={MANUSCRIPT_STATUSES}
                  onRefresh={refresh}
                />
                {/* 시안: 카드는 328로 오른쪽 여백 12(스크롤바 앞까지), 검색 줄은 320. */}
                <div className="-mr-2">{body}</div>
              </div>
              {pagination}
            </section>
          ) : (
            <ManuscriptMetrics counts={counts} />
          )}
        </ScrollPanel>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {renderMobileHeader(null)}
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col gap-4 p-5 tablet:gap-5 desktop:gap-4"
      >
        <h2 className="ds-text-base-none-semibold">{t("title")}</h2>
        <ManuscriptMetrics counts={counts} />
        {/* PC 시안: 집계 카드와 검색 줄 사이 24(본문 간격 16 + 8). */}
        <section className="flex flex-col gap-4 desktop:mt-2">
          <div className="flex flex-col gap-3">
            <ProgressListToolbar
              layout={layout}
              params={params}
              statusLabel={t("filter.status")}
              statusOptions={statusOptions}
              onRefresh={refresh}
              isTabletSingleRow
            />
            {body}
          </div>
          {pagination}
        </section>
      </ScrollPanel>
      <ManuscriptDetailSheet
        isOpen={isDetailOpen}
        title={t("detail.title")}
        isDirty={isEditorDirty}
        onClose={() => setIsDetailOpen(false)}
        className={detailDrawerWidth(isEditorOpen, isMemoOpen)}
      >
        {detail}
      </ManuscriptDetailSheet>
    </div>
  );
}
