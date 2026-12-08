import { useState } from "react";

import { useBillingCards, useSubscriptions } from "@/entities/subscription";
import { PayCard, PayCardAddButton } from "@/shared/components/cards";
import { EmptyState } from "@/shared/components/empty-state";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { useTranslation } from "@/shared/i18n";
import { useDialogTarget } from "@/shared/lib/use-dialog-target";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { canDeleteCard } from "../lib/can-delete-card";
import { useAddBillingCard } from "../lib/use-add-billing-card";
import { useBillingCardActions } from "../lib/use-billing-card-actions";
import { BillingCardMenu } from "./BillingCardMenu";
import { CardChangedDialog } from "./CardChangedDialog";
import { ChangeDefaultCardDialog } from "./ChangeDefaultCardDialog";
import { DeleteCardDialog } from "./DeleteCardDialog";

import type { BillingCard } from "@/entities/subscription";

/** 정기결제 카드는 최대 2장. 2장이면 "카드 추가" 칸이 사라짐. */
const MAX_CARD_COUNT = 2;
// 모바일 비율(186:100)은 패딩 없는 li가 갖고 카드·추가 칸은 그 칸을 채움. 패딩 있는 카드에 aspect-ratio를
// 직접 주면 iOS Safari에서만 카드가 패딩(24px)만큼 커져 추가 칸과 높이가 어긋남(iPhone iOS 26 실측, 메커니즘은 미확인).
const ITEM_CLASS = "max-tablet:aspect-186/100 tablet:contents";
const CARD_SIZE_CLASS = "w-full max-tablet:h-full tablet:w-46.5";

// 섹션명은 "정기결제 카드"로 통일(시안 오기 "정기결제 방법").
// 카드 추가는 이니시스 카드 등록 페이지로 이동하고, 돌아온 결과는 BillingCardResultHandler가 받음.
export function BillingCardList() {
  const { t } = useTranslation("features/manage-billing-cards");
  const { t: tCommon } = useTranslation();
  const { data: cards, isLoading, isError, mutate } = useBillingCards();
  // 구독 결제 상품 표가 이미 읽는 같은 키라 추가 요청은 없음. 기본 카드 삭제를 보여 줄지 가리는 데 씀.
  const { data: subscriptions, isLoading: isSubscriptionsLoading } =
    useSubscriptions();
  const { removeCard, makeDefault } = useBillingCardActions();
  const { add: addCard, isAdding } = useAddBillingCard();
  const deleteDialog = useDialogTarget<BillingCard>();
  const changeDialog = useDialogTarget<BillingCard>();
  const [isChangedOpen, setIsChangedOpen] = useState(false);

  return (
    <section
      className="flex flex-col gap-3 tablet:gap-4"
      aria-labelledby="billing-cards-title"
    >
      <h2
        id="billing-cards-title"
        className="text-base leading-none font-semibold text-foreground"
      >
        {t("title")}
      </h2>
      {isLoading ? (
        <SkeletonGroup className="grid grid-cols-2 gap-4 tablet:flex tablet:gap-5">
          <Skeleton className="h-28 w-full tablet:w-46.5" />
          <Skeleton className="h-28 w-full tablet:w-46.5" />
        </SkeletonGroup>
      ) : isError || !cards ? (
        <EmptyState
          type="alarm"
          title={tCommon("error.unexpected")}
          className="py-10"
          action={
            <Button variant="outline" onClick={() => void mutate()}>
              {tCommon("action.retry")}
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 tablet:flex tablet:flex-wrap tablet:gap-5">
          {cards.map((card) => (
            <li key={card.id} className={ITEM_CLASS}>
              <PayCard
                name={card.issuer}
                number={card.maskedNumber}
                className={cn(
                  CARD_SIZE_CLASS,
                  card.isDefault && "ring-2 ring-primary ring-offset-2",
                )}
                badge={
                  card.isDefault ? (
                    <Badge size="sm">{t("card.default")}</Badge>
                  ) : undefined
                }
                menu={
                  canDeleteCard(card, {
                    cards,
                    subscriptions,
                    isSubscriptionsLoading,
                  }) ? (
                    <BillingCardMenu
                      card={card}
                      onSelectDelete={deleteDialog.open}
                      onSelectChange={changeDialog.open}
                    />
                  ) : undefined
                }
              />
            </li>
          ))}
          {cards.length < MAX_CARD_COUNT && (
            <li className={ITEM_CLASS}>
              <PayCardAddButton
                label={t("card.add")}
                className={CARD_SIZE_CLASS}
                onClick={() => void addCard()}
                disabled={isAdding}
              />
            </li>
          )}
        </ul>
      )}
      <DeleteCardDialog
        open={deleteDialog.isOpen}
        card={deleteDialog.target}
        onCancel={deleteDialog.close}
        onConfirm={() => {
          const target = deleteDialog.target;
          deleteDialog.close();
          if (target) void removeCard(target);
        }}
      />
      <ChangeDefaultCardDialog
        open={changeDialog.isOpen}
        onCancel={changeDialog.close}
        onConfirm={() => {
          const target = changeDialog.target;
          changeDialog.close();
          if (!target) return;
          void makeDefault(target).then((isChanged) => {
            if (isChanged) setIsChangedOpen(true);
          });
        }}
      />
      <CardChangedDialog
        open={isChangedOpen}
        onConfirm={() => setIsChangedOpen(false)}
      />
    </section>
  );
}
