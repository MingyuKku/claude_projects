import { CreatorChannelButton } from "@/entities/creator";
import { toMatchingPlatform } from "@/entities/platform";
import { FullTextHint } from "@/shared/components/full-text-hint";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";

import type { ProposalPaymentItem } from "@/entities/campaign-progress";

// 결제 화면의 "선택한 크리에이터" 카드: 프로필 · 채널 버튼 · 카테고리/캠페인/매칭 금액.
export function PaymentCreatorCard({ item }: { item: ProposalPaymentItem }) {
  const { t } = useTranslation("features/campaign-matching");
  const rows = [
    { id: "category", label: t("payment.category"), value: item.categoryName },
    { id: "campaign", label: t("payment.campaign"), value: item.campaignName },
    {
      id: "amount",
      label: t("payment.matchingAmount"),
      value: t("payment.won", { amount: formatNumber(item.amount) }),
    },
  ];
  return (
    <article className="flex min-w-0 flex-1 flex-col justify-end gap-4 rounded-md border p-4">
      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="xl">
            <AvatarImage src={item.profileImageUrl ?? undefined} alt="" />
            <AvatarPlaceholder />
          </Avatar>
          <div className="flex min-w-0 flex-col gap-1">
            <FullTextHint
              text={item.nickname ?? `@${item.platformId ?? "-"}`}
              overflow="ellipsis"
              className="ds-text-base-none-medium"
            />
            {item.platformId && (
              <FullTextHint
                text={`@${item.platformId}`}
                overflow="ellipsis"
                className="ds-text-base-none-normal text-muted-foreground"
              />
            )}
          </div>
        </div>
        {item.platformIdx !== null && (
          // 채널 주소가 결제 응답에 없어 이동은 꺼 둠(목록·상세와 같음).
          <CreatorChannelButton
            platform={{
              platformIdx: item.platformIdx,
              code: toMatchingPlatform(item.platformIdx),
              name: "",
            }}
            url={null}
            size="sm"
          />
        )}
      </div>
      <dl className="flex flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.id}
            className="flex min-h-5 items-center justify-between gap-3"
          >
            <dt className="shrink-0 ds-text-sm-none-medium text-muted-foreground">
              {row.label}
            </dt>
            <dd className="min-w-0 text-right ds-text-sm-none-normal">
              <FullTextHint
                text={row.value ?? "-"}
                overflow="ellipsis"
                className="text-right"
              />
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
