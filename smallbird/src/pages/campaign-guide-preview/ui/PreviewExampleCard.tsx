import { useState } from "react";

import { FileThumbnail } from "@/shared/components/file-list";
import { MediaViewer } from "@/shared/components/media-viewer";
import { useTranslation } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";

import type { PostingGuideExample } from "@/entities/campaign-progress";
import type { MediaViewerItem } from "@/shared/components/media-viewer";

interface PreviewExampleCardProps {
  example: PostingGuideExample;
  /** 이미지·영상 따로 1부터. */
  number: number;
}

export function PreviewExampleCard({
  example,
  number,
}: PreviewExampleCardProps) {
  const { t } = useTranslation("pages/campaign-guide-preview");
  const { t: tCommon } = useTranslation();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const isVideo = example.mediaType === "VIDEO";
  const items = example.files.flatMap<MediaViewerItem>((file, index) =>
    file.url
      ? [
          {
            type: isVideo ? "video" : "image",
            src: file.url,
            name: isVideo
              ? t("examples.videoName", { index: index + 1 })
              : t("examples.imageName", { index: index + 1 }),
          },
        ]
      : [],
  );
  const text = (
    <>
      {example.title && (
        <p className="ds-text-sm-5-medium wrap-anywhere">{example.title}</p>
      )}
      {example.comment && (
        <p className="ds-text-sm-5-normal wrap-anywhere whitespace-pre-line">
          {example.comment}
        </p>
      )}
    </>
  );

  return (
    <li className="flex flex-col gap-2 rounded-md border border-border p-3 tablet:gap-3 desktop:w-92.75">
      <Badge variant="outline">{t("examples.number", { index: number })}</Badge>
      <div className="flex flex-wrap gap-1">
        {items.map((item, index) => (
          <button
            key={item.src}
            type="button"
            aria-label={
              isVideo
                ? t("examples.playVideo")
                : t("examples.openImage", { index: index + 1 })
            }
            onClick={() => setViewerIndex(index)}
            className="cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <FileThumbnail
              type={item.type}
              src={isVideo ? undefined : item.src}
              videoSrc={isVideo ? item.src : undefined}
              alt={item.name}
            />
          </button>
        ))}
      </div>
      {/* 시안에서 영상 카드만 제목·코멘트가 한 묶음이라 둘 사이 간격이 카드 간격과 다름. */}
      {isVideo ? <div className="flex flex-col gap-2">{text}</div> : text}
      <MediaViewer
        items={items}
        index={viewerIndex}
        onChangeIndex={setViewerIndex}
        onClose={() => setViewerIndex(null)}
        title={t("examples.viewerTitle")}
        downloadLabel=""
        closeLabel={tCommon("action.close")}
        prevLabel={tCommon("attachment.viewer.prev")}
        nextLabel={tCommon("attachment.viewer.next")}
      />
    </li>
  );
}
