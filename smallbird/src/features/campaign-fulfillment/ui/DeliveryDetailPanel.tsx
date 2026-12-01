import { RotateCw } from "lucide-react";
import { tryit } from "radash";
import { useId, useState } from "react";
import { toast } from "sonner";

import {
  saveInvoice,
  useCouriers,
  useDeliveryDetail,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { isApiError } from "@/shared/api";
import { Inform } from "@/shared/components/inform";
import { OptionSelect } from "@/shared/components/option-select";
import { Stepper } from "@/shared/components/stepper";
import { useTranslation } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";

import { INVOICE_MAX_LENGTH } from "../model/constants";
import { CreatorInfoCard } from "./CreatorInfoCard";
import { DetailInfoRow, DetailPanel, DetailSection } from "./DetailPanel";
import { FulfillmentStatusBadge } from "./FulfillmentStatusBadge";

import type { DeliveryDetail } from "@/entities/campaign-progress";

/** 캠페인 최종 종료 뒤에는 서버가 송장 등록을 막음. */
const CONFLICT_STATUS = 409;
const STAGE_KEYS = ["prepare", "start", "transit", "done"] as const;

interface DeliveryDetailPanelProps {
  campaignIdx: number;
  proposalIdx: number;
  isReadOnly: boolean;
  /** TAB·MO는 새로고침이 전체 폭 버튼(시안). */
  isCompact: boolean;
  onClose: () => void;
  /** 송장을 저장하면 목록도 다시 읽음. */
  onSaved: () => void;
}

// 제품 배송 조회. 아래 버튼으로 송장 입력으로 바뀌고 저장하면 조회로 돌아옴.
export function DeliveryDetailPanel({
  campaignIdx,
  proposalIdx,
  isReadOnly,
  isCompact,
  onClose,
  onSaved,
}: DeliveryDetailPanelProps) {
  const { t } = useTranslation("features/campaign-fulfillment");
  const { detail, error, mutate, isValidating } = useDeliveryDetail(
    campaignIdx,
    proposalIdx,
  );
  const [isEditing, setIsEditing] = useState(false);
  const hasInvoice = Boolean(detail?.invoiceNumber);

  if (error && !detail) {
    return (
      <DetailPanel title={t("delivery.detail.title")} onClose={onClose}>
        <LoadError onClickRetry={() => void mutate()} />
      </DetailPanel>
    );
  }
  if (!detail) {
    return (
      <DetailPanel title={t("delivery.detail.title")} onClose={onClose}>
        <Skeleton className="h-50 w-full" />
        <Skeleton className="h-28 w-full" />
      </DetailPanel>
    );
  }

  if (isEditing) {
    return (
      <InvoiceForm
        campaignIdx={campaignIdx}
        proposalIdx={proposalIdx}
        detail={detail}
        onBack={() => setIsEditing(false)}
        onClose={onClose}
        onSaved={() => {
          setIsEditing(false);
          void mutate();
          onSaved();
        }}
      />
    );
  }

  const refresh = () => void mutate();
  return (
    <DetailPanel
      title={t("delivery.detail.title")}
      onClose={onClose}
      footer={
        !isReadOnly && (
          <Button
            className="w-full"
            variant={hasInvoice ? "outline" : "default"}
            onClick={() => setIsEditing(true)}
          >
            {t(hasInvoice ? "delivery.invoice.edit" : "delivery.invoice.add")}
          </Button>
        )
      }
    >
      <DeliverySummary detail={detail} />
      <DetailSection
        title={t("delivery.detail.shipping")}
        className="gap-3"
        action={
          !isCompact && (
            <Button
              variant="outline-foreground"
              size="icon-xs"
              aria-label={t("delivery.detail.refresh")}
              disabled={isValidating}
              onClick={refresh}
            >
              <RotateCw />
            </Button>
          )
        }
      >
        <div className="flex flex-col gap-3">
          <DetailInfoRow label={t("delivery.field.company")}>
            {detail.deliveryCompany ?? <NeedsInput />}
          </DetailInfoRow>
          <DetailInfoRow label={t("delivery.field.invoice")}>
            {detail.invoiceNumber ?? <NeedsInput />}
          </DetailInfoRow>
        </div>
        {isCompact && (
          <Button
            variant="outline-foreground"
            size="sm"
            className="w-full"
            disabled={isValidating}
            onClick={refresh}
          >
            <RotateCw />
            {t("delivery.detail.refreshLabel")}
          </Button>
        )}
        {/* 이미 읽은 상세가 있으면 새로고침 실패를 이전 값 위에 알림(새 값으로 오해하지 않게). */}
        {error && !isValidating && (
          <p role="alert" className="ds-text-sm-5-normal text-destructive">
            {t("delivery.detail.refreshFailed")}
          </p>
        )}
        {/* 안내 → 단계 표시는 20(시안 ShippingProgress), 나머지 묶음 간격은 12. */}
        <div className="flex flex-col gap-5">
          <Inform
            variant="filled"
            // 공통 Inform은 MO 여백 16이지만 이 안내는 시안상 모든 기기 20.
            className="p-5"
            items={[{ id: "auto", text: t("delivery.detail.notice") }]}
          />
          <Stepper
            className="px-12"
            activeCount={hasInvoice ? detail.progressStage + 1 : 0}
            steps={STAGE_KEYS.map((key) => ({
              id: key,
              // 시안은 이름이 칸(24)보다 넓어도 한 줄로 가운데 둠.
              label: (
                <span className="whitespace-nowrap">
                  {t(`delivery.stage.${key}`)}
                </span>
              ),
            }))}
          />
        </div>
      </DetailSection>
    </DetailPanel>
  );
}

function NeedsInput() {
  const { t } = useTranslation("features/campaign-fulfillment");
  return (
    <Badge size="sm" variant="gray">
      {t("delivery.detail.needsInput")}
    </Badge>
  );
}

/** 크리에이터 정보 + 제품 정보(조회·송장 입력 공통). */
function DeliverySummary({ detail }: { detail: DeliveryDetail }) {
  const { t } = useTranslation("features/campaign-fulfillment");
  return (
    <>
      <DetailSection title={t("detail.creator")}>
        <CreatorInfoCard
          creator={detail}
          statusLabel={t("delivery.field.status")}
          status={
            <FulfillmentStatusBadge
              status={detail.status}
              rawStatus={detail.rawStatus}
            />
          }
        />
      </DetailSection>
      {/* 제품 이미지·구매 금액은 API에 없어 이미지 자리만 두고 수량을 보임. */}
      <DetailSection title={t("delivery.detail.product")}>
        <div className="flex items-center gap-5">
          <div aria-hidden className="size-20 shrink-0 rounded-sm bg-muted" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="ds-text-sm-5-semibold wrap-anywhere">
              {detail.productName}
            </p>
            <div className="flex items-center justify-between gap-2 ds-text-xs-4-normal">
              <span className="font-medium text-muted-foreground">
                {t("delivery.field.quantity")}
              </span>
              <span>{detail.quantity ?? "-"}</span>
            </div>
          </div>
        </div>
      </DetailSection>
    </>
  );
}

interface InvoiceFormProps {
  campaignIdx: number;
  proposalIdx: number;
  detail: DeliveryDetail;
  onBack: () => void;
  onClose: () => void;
  onSaved: () => void;
}

function InvoiceForm({
  campaignIdx,
  proposalIdx,
  detail,
  onBack,
  onClose,
  onSaved,
}: InvoiceFormProps) {
  const { t } = useTranslation("features/campaign-fulfillment");
  const { t: tCommon } = useTranslation();
  const {
    couriers,
    error: courierError,
    mutate: retryCouriers,
  } = useCouriers();
  const [company, setCompany] = useState(detail.deliveryCompany ?? "");
  const [invoice, setInvoice] = useState(detail.invoiceNumber ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const companyId = useId();
  const invoiceId = useId();
  const isEdit = Boolean(detail.invoiceNumber);
  const canSave = company !== "" && invoice.trim() !== "" && !isSaving;

  async function handleSave() {
    setIsSaving(true);
    const [error] = await tryit(saveInvoice)(campaignIdx, proposalIdx, {
      deliveryCompany: company,
      invoiceNumber: invoice.trim(),
    });
    setIsSaving(false);
    if (error) {
      toast.error(
        isApiError(error) && error.status === CONFLICT_STATUS
          ? t("delivery.invoice.closed")
          : tCommon("error.unexpected"),
      );
      return;
    }
    toast(t(isEdit ? "delivery.invoice.edited" : "delivery.invoice.added"));
    onSaved();
  }

  return (
    <DetailPanel
      title={t(
        isEdit ? "delivery.invoice.editTitle" : "delivery.invoice.addTitle",
      )}
      onBack={onBack}
      onClose={onClose}
      footer={
        <Button
          className="w-full"
          disabled={!canSave}
          onClick={() => void handleSave()}
        >
          {t(isEdit ? "delivery.invoice.editDone" : "delivery.invoice.addDone")}
        </Button>
      }
    >
      <DeliverySummary detail={detail} />
      <DetailSection title={t("delivery.invoice.section")}>
        <div className="flex flex-col gap-2">
          <label htmlFor={companyId} className="ds-text-sm-5-medium">
            {t("delivery.field.company")}
          </label>
          <OptionSelect
            id={companyId}
            value={company}
            options={(couriers ?? []).map((courier) => ({
              value: courier.name,
              label: courier.name,
            }))}
            placeholder={t("delivery.invoice.companyPlaceholder")}
            disabled={!couriers}
            onChangeValue={setCompany}
          />
          {courierError && !couriers && (
            <div className="flex items-center justify-between gap-2">
              <p className="ds-text-sm-5-normal text-destructive">
                {tCommon("error.unexpected")}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void retryCouriers()}
              >
                {tCommon("action.retry")}
              </Button>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={invoiceId} className="ds-text-sm-5-medium">
            {t("delivery.invoice.numberLabel")}
          </label>
          <Input
            id={invoiceId}
            value={invoice}
            inputMode="numeric"
            maxLength={INVOICE_MAX_LENGTH}
            placeholder={t("delivery.invoice.numberPlaceholder")}
            onChange={(event) => setInvoice(event.target.value)}
          />
        </div>
      </DetailSection>
    </DetailPanel>
  );
}
