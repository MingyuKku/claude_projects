import { FullTextHint } from "@/shared/components/full-text-hint";
import { useTranslation } from "@/shared/i18n";
import { EMPTY_VALUE } from "@/shared/lib";

export interface ProposalCampaignSummary {
  brandName: string | null;
  campaignCode: string;
  thumbnailUrl: string | null;
}

/** 제안할 캠페인이 정해져 있어 목록 대신 기본 정보를 보임. */
export function CampaignSummary({
  name,
  brandName,
  campaignCode,
  thumbnailUrl,
}: ProposalCampaignSummary & { name: string }) {
  const { t } = useTranslation("features/propose-campaign");
  const rows = [
    [t("campaign.brandName"), brandName ?? EMPTY_VALUE],
    [t("campaign.code"), campaignCode],
  ];

  return (
    <section className="flex min-w-0 shrink-0 flex-col gap-4">
      <h3 className="ds-text-sm-none-semibold text-foreground">
        {t("campaign.basicTitle")}
      </h3>
      <div className="flex items-start ds-gap-3 rounded-lg border ds-p-3_5">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt=""
            className="size-16.25 shrink-0 rounded-md border object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="size-16.25 shrink-0 rounded-md border bg-muted"
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col ds-gap-1_5">
          <FullTextHint
            text={name}
            className="ds-text-sm-5-semibold text-foreground"
          />
          <dl className="flex flex-col ds-gap-1_5">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between">
                <dt className="shrink-0 ds-text-xs-4-medium text-muted-foreground">
                  {label}
                </dt>
                <dd className="truncate ds-text-xs-4-normal text-foreground">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
