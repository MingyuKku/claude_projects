import { useState } from "react";

import { useCreatorTerms } from "@/entities/creator";
import { DatePicker } from "@/shared/components/date-picker";
import { Inform } from "@/shared/components/inform";
import { PriceField } from "@/shared/components/text-field";
import { formatNumber, formatNumericDate, useTranslation } from "@/shared/i18n";
import { fromIsoDate, toIsoDate } from "@/shared/lib";

import {
  isFeeVisible,
  parseAmount,
  parseFeeRate,
} from "../model/proposal-form";
import { CampaignSection } from "./CampaignSection";
import { CampaignSummary } from "./CampaignSummary";

import type { ProposalForm } from "../model/proposal-form";
import type { ProposalCampaignSummary } from "./CampaignSummary";
import type { ProposalCampaign } from "@/entities/creator";
import type { ReactNode } from "react";

interface ProposalFieldsProps {
  campaigns: ProposalCampaign[];
  form: ProposalForm;
  onChangeForm: (form: ProposalForm) => void;
  /** 있으면 캠페인 목록 대신 고른 캠페인의 기본 정보를 보임. */
  campaignSummary?: ProposalCampaignSummary;
}

function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-14 items-center border-b">
      <p className="min-w-0 flex-1 truncate px-4 ds-text-sm-5-normal text-foreground">
        {label}
      </p>
      <div className="w-47 shrink-0 px-4">{children}</div>
    </div>
  );
}

function getToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export function ProposalFields({
  campaigns,
  form,
  onChangeForm,
  campaignSummary,
}: ProposalFieldsProps) {
  const { t } = useTranslation("features/propose-campaign");
  const { term } = useCreatorTerms();
  const [today] = useState(getToday);
  const startDate = fromIsoDate(form.startDate);
  const startDateLabel = t("form.startDate");

  return (
    <>
      {campaignSummary && form.campaign ? (
        <CampaignSummary {...campaignSummary} name={form.campaign.name} />
      ) : (
        <CampaignSection
          campaigns={campaigns}
          selectedIdx={form.campaign?.campaignIdx}
          onSelectCampaign={(campaign) => onChangeForm({ ...form, campaign })}
        />
      )}
      <section className="flex shrink-0 flex-col gap-4">
        <h3 className="ds-text-sm-none-semibold text-foreground">
          {t("form.title")}
        </h3>
        <div>
          <FieldRow label={t("form.amount")}>
            <PriceField
              aria-label={t("form.amount")}
              unit={term("won")}
              value={form.amount === null ? "" : formatNumber(form.amount)}
              onChange={(event) =>
                onChangeForm({
                  ...form,
                  amount: parseAmount(event.target.value),
                })
              }
            />
          </FieldRow>
          {isFeeVisible(form) && (
            <FieldRow label={t("form.fee")}>
              <PriceField
                aria-label={t("form.fee")}
                unit={form.feeRate === null ? "" : "%"}
                placeholder={t("form.feePlaceholder")}
                value={form.feeRate ?? ""}
                onChange={(event) =>
                  onChangeForm({
                    ...form,
                    feeRate: parseFeeRate(event.target.value),
                  })
                }
              />
            </FieldRow>
          )}
        </div>
      </section>
      {form.campaign?.isGroupBuy && (
        <section className="flex shrink-0 flex-col gap-4">
          <h3 className="ds-text-sm-none-semibold text-foreground">
            {t("form.extraTitle")}
          </h3>
          <div className="flex flex-col gap-2">
            <div>
              <FieldRow label={startDateLabel}>
                <DatePicker
                  // 버튼 이름이 라벨로 바뀌어, 고른 날짜도 함께 읽히게 함.
                  aria-label={
                    startDate
                      ? `${startDateLabel} ${formatNumericDate(startDate)}`
                      : startDateLabel
                  }
                  placeholder={t("form.startDatePlaceholder")}
                  value={startDate}
                  formatValue={formatNumericDate}
                  onValueChange={(date) => {
                    if (date) {
                      onChangeForm({ ...form, startDate: toIsoDate(date) });
                    }
                  }}
                  isSheetOnMobile
                  calendarProps={{
                    disabled: { before: today },
                    defaultMonth: startDate,
                  }}
                />
              </FieldRow>
              <FieldRow label={t("form.guarantee")}>
                <PriceField
                  aria-label={t("form.guarantee")}
                  unit={term("won")}
                  value={
                    form.guaranteeAmount === null
                      ? ""
                      : formatNumber(form.guaranteeAmount)
                  }
                  onChange={(event) =>
                    onChangeForm({
                      ...form,
                      guaranteeAmount: parseAmount(event.target.value),
                    })
                  }
                />
              </FieldRow>
            </div>
            <Inform
              variant="filled"
              items={[{ id: "guarantee", text: t("form.guaranteeNotice") }]}
            />
          </div>
        </section>
      )}
    </>
  );
}
