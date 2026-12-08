import { GripVertical, Plus, X } from "lucide-react";
import { useRef } from "react";

import { POSTING_GUIDE_LIMITS } from "@/entities/campaign-progress";
import { FileThumbnail } from "@/shared/components/file-list";
import { FormField } from "@/shared/components/form-field";
import { TextField } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { SortableGrid, SortableItem } from "@/shared/lib/Sortable";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import { ExampleTimecodes } from "./ExampleTimecodes";

import type { ExampleActions } from "../../model/use-example-actions";
import type { PostingGuideExample } from "@/entities/campaign-progress";
import type { SyntheticEvent } from "react";

export const IMAGE_ACCEPT = "image/*";
export const VIDEO_ACCEPT = "video/*";

/** 카드 끌기(SortableItem의 li에 걸림)가 안쪽 입력·썸네일 끌기로 번지지 않게 막음. */
const stopDrag = {
  onMouseDown: (event: SyntheticEvent) => event.stopPropagation(),
  onTouchStart: (event: SyntheticEvent) => event.stopPropagation(),
  onKeyDown: (event: SyntheticEvent) => event.stopPropagation(),
};

interface ExampleCardProps {
  example: PostingGuideExample;
  index: number;
  actions: ExampleActions;
  disabled: boolean;
  /** 유튜브·틱톡·릴스 캠페인의 영상만 구간 입력(B-13). */
  hasTimecodes: boolean;
  /** 카드 순서 손잡이(SortableItem). 없으면 순서를 못 바꿈. */
  handleProps?: Record<string, unknown>;
}

export function ExampleCard({
  example,
  index,
  actions,
  disabled,
  hasTimecodes,
  handleProps,
}: ExampleCardProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const type = example.mediaType;
  const inputRef = useRef<HTMLInputElement>(null);
  const { title, comment } = actions.textOf(example);
  const isImage = type === "IMAGE";

  return (
    <div className="group/card flex flex-col gap-3">
      <div className="flex flex-col items-end gap-3 tablet:flex-row tablet:items-start tablet:justify-between">
        {!disabled && (
          <Button
            variant="outline-foreground"
            size="icon-sm"
            aria-label={t("examples.removeCard", { index: index + 1 })}
            className="tablet:order-2"
            {...stopDrag}
            onClick={() => actions.removeCard(example.idx)}
          >
            <X />
          </Button>
        )}
        <div className="flex min-w-0 gap-3 self-stretch tablet:order-1 tablet:self-auto">
          {handleProps && (
            <button
              type="button"
              {...handleProps}
              aria-label={t("examples.reorderCard", { index: index + 1 })}
              className="flex h-6 w-4.5 shrink-0 cursor-grab items-center justify-center rounded-sm bg-border opacity-0 outline-none group-focus-within/card:opacity-100 group-hover/card:opacity-100 focus-visible:ring-2 focus-visible:ring-primary pointer-coarse:opacity-100"
            >
              <GripVertical aria-hidden className="size-3.5" />
            </button>
          )}
          <div {...stopDrag} className="flex min-w-0 flex-wrap gap-1">
            {isImage ? (
              <ImageFiles
                example={example}
                actions={actions}
                disabled={disabled}
              />
            ) : (
              <FileThumbnail
                type="video"
                videoSrc={example.files[0]?.url ?? undefined}
                alt={t("examples.file", { index: 1 })}
              />
            )}
            {isImage &&
              actions.pendingImagesOf(example.idx).map((image, index) => (
                <FileThumbnail
                  key={image.key}
                  src={image.url}
                  alt={t("examples.file", {
                    index: example.files.length + index + 1,
                  })}
                  onClickRemove={
                    disabled
                      ? undefined
                      : () => actions.removePendingImage(example.idx, image.key)
                  }
                  removeLabel={t("examples.removeFile", {
                    index: example.files.length + index + 1,
                  })}
                />
              ))}
            {isImage && !disabled && (
              <>
                <button
                  type="button"
                  disabled={actions.isBusy}
                  onClick={() => inputRef.current?.click()}
                  className="flex size-20 shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border border-border bg-background px-2 ds-text-sm-5-normal text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus aria-hidden className="size-5" />
                  {t("examples.addFile")}
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept={IMAGE_ACCEPT}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="hidden"
                  onChange={(event) => {
                    const files = [...(event.target.files ?? [])];
                    event.target.value = "";
                    actions.addFiles(example.idx, files);
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>
      <div {...stopDrag} className="flex flex-col gap-3">
        <FormField
          label={t(`examples.title.${type}`)}
          isRequired
          disabled={disabled}
        >
          {(control) => (
            <Input
              {...control}
              maxLength={POSTING_GUIDE_LIMITS.exampleTitleLength}
              placeholder={t(`examples.titlePlaceholder.${type}`)}
              value={title}
              onChange={(event) =>
                actions.changeText(example, { title: event.target.value })
              }
            />
          )}
        </FormField>
        <FormField
          label={t(`examples.comment.${type}`)}
          isRequired
          disabled={disabled}
        >
          {(control) => (
            <TextField
              {...control}
              variant="count"
              isWide
              textareaClassName="h-22"
              maxLength={POSTING_GUIDE_LIMITS.exampleCommentLength}
              placeholder={t(`examples.commentPlaceholder.${type}`)}
              value={comment}
              onChange={(event) =>
                actions.changeText(example, { comment: event.target.value })
              }
            />
          )}
        </FormField>
      </div>
      {!isImage && hasTimecodes && (
        <div {...stopDrag}>
          <ExampleTimecodes
            timecodes={example.timecodes}
            disabled={disabled || actions.isBusy}
            onSave={(range, timecodeIdx) =>
              actions.saveTimecode(example.idx, range, timecodeIdx)
            }
            onRemove={(timecodeIdx) =>
              actions.removeTimecode(example.idx, timecodeIdx)
            }
          />
        </div>
      )}
    </div>
  );
}

interface ImageFilesProps {
  example: PostingGuideExample;
  actions: ExampleActions;
  disabled: boolean;
}

/** 카드 안 이미지. 두 장 이상이면 끌어서 순서를 바꿈(B-18). */
function ImageFiles({ example, actions, disabled }: ImageFilesProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const ids = example.files.map((file) => String(file.idx));
  const canReorder = !disabled && !actions.isBusy && ids.length > 1;
  return (
    <SortableGrid
      ids={ids}
      onChangeOrder={(from, to) => {
        const next = [...example.files];
        const [moved] = next.splice(from, 1);
        if (moved) next.splice(to, 0, moved);
        actions.reorderFiles(
          example.idx,
          next.map((file) => file.idx),
        );
      }}
      renderOverlay={(id) => (
        <FileThumbnail
          src={
            example.files.find((file) => String(file.idx) === id)?.url ??
            undefined
          }
          alt=""
          className="shadow-lg"
        />
      )}
      announcements={{
        instructions: t("examples.reorder.guide"),
        pickedUp: (index) => t("examples.reorder.pickedUp", { index }),
        moved: (index) => t("examples.reorder.moved", { index }),
        dropped: (index) => t("examples.reorder.dropped", { index }),
        cancelled: () => t("examples.reorder.cancelled"),
      }}
      className="contents"
    >
      {example.files.map((file, index) => (
        <SortableItem
          key={file.idx}
          id={String(file.idx)}
          disabled={!canReorder}
          className="group/file relative"
        >
          {({ handleProps }) => (
            <>
              <FileThumbnail
                src={file.url ?? undefined}
                alt={t("examples.file", { index: index + 1 })}
                onClickRemove={
                  disabled
                    ? undefined
                    : () => actions.removeFile(example.idx, file.idx)
                }
                removeLabel={t("examples.removeFile", { index: index + 1 })}
              />
              {canReorder && (
                <button
                  type="button"
                  {...handleProps}
                  aria-label={t("examples.reorderFile", { index: index + 1 })}
                  className="absolute top-0.75 left-0.75 flex h-4 w-3 cursor-grab items-center justify-center rounded-sm bg-border opacity-0 outline-none group-focus-within/file:opacity-100 group-hover/file:opacity-100 focus-visible:ring-2 focus-visible:ring-primary pointer-coarse:opacity-100"
                >
                  <GripVertical aria-hidden className="size-2.5" />
                </button>
              )}
            </>
          )}
        </SortableItem>
      ))}
    </SortableGrid>
  );
}
