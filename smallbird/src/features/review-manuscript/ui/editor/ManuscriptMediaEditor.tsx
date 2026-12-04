import {
  ChevronLeft,
  ChevronRight,
  Image,
  Play,
  Plus,
  Video,
  X,
} from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import type { EditableMedia } from "../../lib/media-changes";

interface ManuscriptMediaEditorProps {
  /** 유튜브·틱톡·쇼츠는 동영상만(v2 "동영상업로드"), 그 밖은 사진 및 동영상. */
  isVideoOnly: boolean;
  items: EditableMedia[];
  disabled: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
  onMove: (key: string, delta: -1 | 1) => void;
}

// 원고 사진·동영상(v2 업로드 상자 자리, 디자인 시안 전 임시 모양). 바꾼 것은 임시 저장·수정 요청 때 보냄.
export function ManuscriptMediaEditor({
  isVideoOnly,
  items,
  disabled,
  onAdd,
  onRemove,
  onMove,
}: ManuscriptMediaEditorProps) {
  const { t } = useTranslation("features/review-manuscript");
  const inputRef = useRef<HTMLInputElement>(null);
  const label = t(isVideoOnly ? "editor.media.video" : "editor.media.all");

  function handlePick(files: File[]) {
    const accepted = files.filter(
      (file) =>
        file.type.startsWith("video/") ||
        (!isVideoOnly && file.type.startsWith("image/")),
    );
    if (accepted.length < files.length)
      toast.error(
        t(isVideoOnly ? "editor.media.videoOnly" : "editor.media.mediaOnly"),
      );
    if (accepted.length > 0) onAdd(accepted);
  }

  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 className="ds-text-sm-5-medium">
            {label} ({items.length})
          </h3>
          <p className="ds-text-xs-4-normal text-muted-foreground">
            {t("editor.media.orderHint")}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <Plus />
          {t("editor.media.add")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          aria-hidden
          tabIndex={-1}
          accept={isVideoOnly ? "video/*" : "image/*,video/*"}
          onChange={(event) => {
            handlePick([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border px-4 py-8 text-muted-foreground">
          <div className="flex gap-3 [&_svg]:size-6">
            {!isVideoOnly && <Image aria-hidden />}
            <Video aria-hidden />
          </div>
          <p className="ds-text-sm-5-normal">
            {t(
              isVideoOnly ? "editor.media.emptyVideo" : "editor.media.emptyAll",
            )}
          </p>
        </div>
      ) : (
        <ol className="grid grid-cols-3 gap-2 tablet:grid-cols-5">
          {items.map((item, index) => {
            const name = t(
              item.isVideo ? "editor.media.videoAlt" : "editor.media.photoAlt",
              {
                index: index + 1,
              },
            );
            return (
              <li
                key={item.key}
                className="relative flex aspect-square flex-col overflow-hidden rounded-md border bg-muted"
              >
                {item.isVideo && "file" in item ? (
                  <video
                    src={item.url}
                    muted
                    preload="metadata"
                    aria-label={name}
                    className="size-full object-cover"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={name}
                    className="size-full object-cover"
                  />
                )}
                {item.isVideo && (
                  <Play
                    aria-hidden
                    className="absolute top-1/2 left-1/2 size-6 -translate-1/2 fill-background text-background"
                  />
                )}
                <span className="absolute top-1 left-1 rounded-sm bg-foreground/70 px-1.5 ds-text-xs-4-normal text-background">
                  {index + 1}
                </span>
                <Button
                  variant="outline-foreground"
                  size="icon-xs"
                  className="absolute top-1 right-1"
                  aria-label={t("editor.media.remove", { name })}
                  disabled={disabled}
                  onClick={() => onRemove(item.key)}
                >
                  <X />
                </Button>
                <div className="absolute inset-x-1 bottom-1 flex justify-between">
                  <Button
                    variant="outline-foreground"
                    size="icon-xs"
                    aria-label={t("editor.media.moveBack", { name })}
                    disabled={disabled || index === 0}
                    onClick={() => onMove(item.key, -1)}
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    variant="outline-foreground"
                    size="icon-xs"
                    aria-label={t("editor.media.moveForward", { name })}
                    disabled={disabled || index === items.length - 1}
                    onClick={() => onMove(item.key, 1)}
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
