import { Plus } from "lucide-react";
import { useRef } from "react";

import { useTranslation } from "@/shared/i18n";
import { SortableGrid, SortableItem } from "@/shared/lib/sortable";
import { Button } from "@/shared/ui/button";

import { ExampleCard, IMAGE_ACCEPT, VIDEO_ACCEPT } from "./ExampleCard";

import type { ExampleActions } from "../../model/use-example-actions";
import type {
  PostingGuideExample,
  PostingGuideMediaType,
} from "@/entities/campaign-progress";

interface ExampleSectionProps {
  type: PostingGuideMediaType;
  /** 가이드 전체 카드(서버 순서). 이 섹션은 같은 종류만 보이고, 순서 저장은 전체 목록으로 보냄. */
  examples: PostingGuideExample[];
  actions: ExampleActions;
  disabled: boolean;
  hasTimecodes: boolean;
}

// 이미지·영상 예시 섹션: PC 3열(추가 버튼도 카드 칸), TAB·MO 1열 + 아래 전체 폭 추가 버튼.
export function ExampleSection({
  type,
  examples,
  actions,
  disabled,
  hasTimecodes,
}: ExampleSectionProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const inputRef = useRef<HTMLInputElement>(null);
  const cards = examples.filter((example) => example.mediaType === type);
  const ids = cards.map((example) => String(example.idx));
  // 저장 중에는 순서를 못 바꿈(옛 목록으로 순서를 보내면 서버가 거절함).
  const canReorder = !disabled && !actions.isBusy && cards.length > 1;

  function moveCard(from: number, to: number) {
    const next = [...cards];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    // 다른 종류 카드는 제자리에 두고 이 종류 카드 자리만 새 순서로 채움.
    const queue = [...next];
    actions.reorderCards(
      examples.map((example) =>
        example.mediaType === type
          ? (queue.shift() ?? example).idx
          : example.idx,
      ),
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <h3 className="ds-text-sm-5-medium">{t(`examples.section.${type}`)}</h3>
      <SortableGrid
        ids={ids}
        onChangeOrder={moveCard}
        renderOverlay={(id) => (
          <div className="h-full rounded-md border border-border bg-background p-3 ds-text-sm-5-medium shadow-lg">
            {cards.find((example) => String(example.idx) === id)?.title}
          </div>
        )}
        announcements={{
          instructions: t("examples.reorder.guide"),
          pickedUp: (index) => t("examples.reorder.pickedUp", { index }),
          moved: (index) => t("examples.reorder.moved", { index }),
          dropped: (index) => t("examples.reorder.dropped", { index }),
          cancelled: () => t("examples.reorder.cancelled"),
        }}
        className="grid gap-4 desktop:grid-cols-3"
      >
        {cards.map((example, index) => (
          <SortableItem
            key={example.idx}
            id={String(example.idx)}
            disabled={!canReorder}
            className="rounded-md border border-border bg-background p-3"
          >
            {({ handleProps }) => (
              <ExampleCard
                example={example}
                index={index}
                actions={actions}
                disabled={disabled}
                hasTimecodes={hasTimecodes}
                handleProps={canReorder ? handleProps : undefined}
              />
            )}
          </SortableItem>
        ))}
        {!disabled && (
          <li>
            <Button
              variant="outline"
              className="h-9.5 w-full text-primary desktop:h-full desktop:min-h-89"
              disabled={actions.isBusy}
              onClick={() => inputRef.current?.click()}
            >
              <Plus />
              {t(`examples.add.${type}`)}
            </Button>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={type === "IMAGE" ? IMAGE_ACCEPT : VIDEO_ACCEPT}
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                event.target.value = "";
                actions.addCard(files, type);
              }}
            />
          </li>
        )}
      </SortableGrid>
    </section>
  );
}
