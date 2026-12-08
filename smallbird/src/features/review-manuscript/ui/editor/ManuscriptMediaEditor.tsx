import { ChevronLeft, ChevronRight, Play, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useTranslation } from "@/shared/i18n";
import { formatDuration } from "@/shared/lib/format-duration";

import type { EditableMedia } from "../../lib/media-changes";
import type { ReactNode } from "react";

interface ManuscriptMediaEditorProps {
  /** 유튜브·틱톡·쇼츠·릴스는 동영상만, 그 밖은 이미지와 동영상. */
  isVideoOnly: boolean;
  items: EditableMedia[];
  disabled: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
  onMove: (key: string, delta: -1 | 1) => void;
}

/** 플랫폼별로 올릴 수 있는 개수(시안 안내 문구 기준). */
const LIMIT = {
  all: { image: 4, video: 1 },
  video: { image: 0, video: 4 },
} as const;

// 미리보기 위 작은 버튼(삭제·순서). 시안에는 없고 디자이너 답 전까지 둠(사용자 2026-12-04).
const CONTROL_CLASS_NAME =
  "flex size-5 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4";

// 원고 이미지·동영상: 업로드 상자 + 올린 순서대로 미리보기. 바꾼 것은 임시 저장·수정 요청 때 보냄.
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
  const kind = isVideoOnly ? "video" : "all";
  const limit = LIMIT[kind];
  const label = t(`editor.media.label.${kind}`);
  const imageLeft = limit.image - items.filter((item) => !item.isVideo).length;
  const videoLeft = limit.video - items.filter((item) => item.isVideo).length;
  const isFull = imageLeft <= 0 && videoLeft <= 0;

  function handlePick(files: File[]) {
    const valid = files.filter(
      (file) =>
        file.type.startsWith("video/") ||
        (!isVideoOnly && file.type.startsWith("image/")),
    );
    if (valid.length < files.length)
      toast.error(
        t(isVideoOnly ? "editor.media.videoOnly" : "editor.media.mediaOnly"),
      );
    let images = imageLeft;
    let videos = videoLeft;
    const accepted = valid.filter((file) =>
      file.type.startsWith("video/") ? videos-- > 0 : images-- > 0,
    );
    if (accepted.length < valid.length)
      toast.error(t(`editor.media.limit.${kind}`));
    if (accepted.length > 0) onAdd(accepted);
  }

  return (
    // 끌어다 놓기는 꺼진 버튼에 이벤트가 안 올 수 있어 감싼 영역에서 받음(안 막으면 브라우저가 파일을 열어 편집 내용을 잃음).
    <section
      aria-label={label}
      className="flex flex-col gap-2"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (disabled || isFull) return;
        handlePick([...event.dataTransfer.files]);
      }}
    >
      <div className="flex flex-col gap-2">
        <h3 className="ds-text-sm-5-medium">
          {label}
          <span className="ds-text-sm-5-semibold text-primary"> *</span>
        </h3>
        <p className="ds-text-sm-5-normal text-muted-foreground">
          {t("editor.media.hint.order")}{" "}
          <span className="max-tablet:block">
            {t(`editor.media.hint.${kind}`)}
          </span>
        </p>
      </div>
      <button
        type="button"
        disabled={disabled || isFull}
        onClick={() => inputRef.current?.click()}
        className="flex min-h-61 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border bg-background p-4 text-center text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 tablet:min-h-35 tablet:p-5"
      >
        <Upload aria-hidden className="size-5" />
        <span className="flex flex-col gap-0.5">
          <span className="ds-text-sm-5-normal">
            {t("editor.media.upload")}
          </span>
          <span className="ds-text-xs-4-normal opacity-50">
            {t(`editor.media.uploadLimit.${kind}`)}
          </span>
        </span>
      </button>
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
      {items.length > 0 && (
        // MO는 시안 5칸(59px)에 삭제·순서 버튼이 안 들어가 4칸으로 둠.
        <ol className="grid grid-cols-4 gap-2 tablet:grid-cols-5 desktop:max-w-138.5">
          {items.map((item, index) => {
            const name = t(
              item.isVideo ? "editor.media.videoAlt" : "editor.media.photoAlt",
              { index: index + 1 },
            );
            return (
              <li
                key={item.key}
                className="relative aspect-square overflow-hidden rounded-md border bg-muted"
              >
                <MediaPreview item={item} name={name}>
                  <div className="absolute inset-x-1 top-1 flex justify-between gap-0.5">
                    <div className="flex gap-0.5">
                      <button
                        type="button"
                        className={CONTROL_CLASS_NAME}
                        aria-label={t("editor.media.moveBack", { name })}
                        disabled={disabled || index === 0}
                        onClick={() => onMove(item.key, -1)}
                      >
                        <ChevronLeft aria-hidden />
                      </button>
                      <button
                        type="button"
                        className={CONTROL_CLASS_NAME}
                        aria-label={t("editor.media.moveForward", { name })}
                        disabled={disabled || index === items.length - 1}
                        onClick={() => onMove(item.key, 1)}
                      >
                        <ChevronRight aria-hidden />
                      </button>
                    </div>
                    <button
                      type="button"
                      className={CONTROL_CLASS_NAME}
                      aria-label={t("editor.media.remove", { name })}
                      disabled={disabled}
                      onClick={() => onRemove(item.key)}
                    >
                      <X aria-hidden />
                    </button>
                  </div>
                </MediaPreview>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/**
 * 미리보기 한 칸. 영상은 가운데 재생 표시와 오른쪽 아래 길이.
 * 길이는 새로 고른 파일이면 파일에서 읽고, 서버 영상은 서버 값(B-70 전에는 없어서 숨김).
 */
function MediaPreview({
  item,
  name,
  children,
}: {
  item: EditableMedia;
  name: string;
  children: ReactNode;
}) {
  const [fileDuration, setFileDuration] = useState<number | null>(null);
  const duration = "file" in item ? fileDuration : item.existing.duration;
  return (
    <>
      {item.isVideo && "file" in item ? (
        <video
          src={item.url}
          muted
          preload="metadata"
          aria-label={name}
          className="size-full object-cover"
          onLoadedMetadata={(event) =>
            setFileDuration(event.currentTarget.duration)
          }
        />
      ) : (
        <img src={item.url} alt={name} className="size-full object-cover" />
      )}
      {item.isVideo && (
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 flex size-10 -translate-1/2 items-center justify-center rounded-full bg-foreground/50 text-white"
        >
          <Play className="size-4 fill-current" />
        </span>
      )}
      {item.isVideo && duration !== null && Number.isFinite(duration) && (
        <span className="absolute right-1 bottom-1 flex h-4 items-center rounded-md bg-slate-700/70 px-1.5 ds-text-xs-5-medium text-white tablet:h-5">
          {formatDuration(duration)}
        </span>
      )}
      {children}
    </>
  );
}
