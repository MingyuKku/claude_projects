import { ArrowLeft, ArrowRight, Download, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useState } from "react";

import { FileThumbnail } from "@/shared/components/file-list";
import { cn } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";

export interface MediaViewerItem {
  type: "image" | "video";
  src: string;
  name: string;
  /** 받기 주소. 없으면 다운로드 버튼을 숨김. */
  downloadHref?: string;
}

// 전체 화면 컨테이너는 크기가 변하면 어색해 fade만 하고(DialogContent 기본 줌을 끔), 가운데 미디어만 열릴 때 줌을 줌.
// fade 변수는 자식에게 상속돼 컨테이너 fade와 곱해지므로(투명도가 제곱 곡선) 미디어의 fade는 1로 고정함.
// 화살표가 있는 영역에는 transform을 걸지 않으려고 이미지·영상에 직접 붙이고, 이전·다음으로 넘길 때는
// 영상이 새 요소로 바뀌며 줌이 다시 돌지 않도록 뺌.
const MEDIA_ZOOM =
  "group-data-[state=open]/viewer:animate-in group-data-[state=open]/viewer:fade-in-100 group-data-[state=open]/viewer:zoom-in-95";

interface MediaViewerProps {
  items: readonly MediaViewerItem[];
  /** 보고 있는 항목. null이면 닫혀 있음. */
  index: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
  title: string;
  downloadLabel: string;
  closeLabel: string;
  prevLabel: string;
  nextLabel: string;
}

// Figma 첨부 이미지 다운로드 뷰어(5218:34450 PC, 6791:60181 TAB, 6791:64741 MO): 어두운 전체 화면 위에
// 상단 줄(제목·다운로드·닫기), 큰 미디어, 좌우 화살표, 하단 썸네일 줄.
export function MediaViewer({
  items,
  index,
  onChangeIndex,
  onClose,
  title,
  downloadLabel,
  closeLabel,
  prevLabel,
  nextLabel,
}: MediaViewerProps) {
  const openItem = index === null ? undefined : items[index];
  const isOpen = index !== null && Boolean(openItem);
  // 닫히는 fade 동안 미디어가 먼저 사라지지 않도록 마지막 항목을 유지함.
  const [lastItem, setLastItem] = useState(openItem);
  if (openItem && openItem.src !== lastItem?.src) setLastItem(openItem);
  const current = openItem ?? lastItem;
  const count = items.length;
  // 한 번이라도 넘기면 닫힐 때까지 줌을 뺌. 닫히면 다음 열림을 위해 되돌림(렌더 중 상태 맞춤).
  const [hasMoved, setHasMoved] = useState(false);
  if (!isOpen && hasMoved) setHasMoved(false);
  const change = (nextIndex: number) => {
    setHasMoved(true);
    onChangeIndex(nextIndex);
  };
  const move = (step: number) =>
    index !== null && change((index + step + count) % count);
  const mediaZoom = hasMoved ? undefined : MEDIA_ZOOM;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-slate-800/80"
        className="group/viewer top-0 left-0 grid h-dvh max-w-none translate-x-0 translate-y-0 grid-rows-[auto_1fr_auto] gap-0 rounded-none border-0 bg-transparent p-0 text-white shadow-none data-[state=closed]:zoom-out-100! data-[state=open]:zoom-in-100! sm:max-w-none"
        // 설명이 없는 미디어 뷰어라 Radix 경고를 끔.
        aria-describedby={undefined}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
      >
        <header className="flex h-13 items-center gap-2 bg-slate-800 pr-2.5 pl-4 tablet:h-20 tablet:pr-5 tablet:pl-7 desktop:pl-8">
          <DialogTitle className="text-base font-semibold tablet:text-xl tablet:tracking-[-0.6px]">
            {title}
          </DialogTitle>
          {current?.downloadHref && (
            <a
              href={current.downloadHref}
              target="_blank"
              rel="noreferrer"
              aria-label={downloadLabel}
              className="flex size-10 items-center justify-center rounded-lg hover:bg-white/10 tablet:size-12"
            >
              <Download className="size-4 tablet:size-6" />
            </a>
          )}
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="ml-auto flex size-10 items-center justify-center rounded-lg hover:bg-white/10 tablet:size-12"
          >
            <X className="size-4 tablet:size-6" />
          </DialogPrimitive.Close>
        </header>
        {/* 화살표는 PC·TAB 시안에서 화면 세로 가운데(relative 를 풀어 다이얼로그 기준), MO 는 이미지 영역 가운데. */}
        <div className="relative flex min-h-0 items-center justify-center p-4 tablet:static tablet:p-8">
          {current?.type === "video" ? (
            <video
              key={current.src}
              src={current.src}
              controls
              autoPlay
              className={cn("max-h-full max-w-full", mediaZoom)}
            >
              {/* 사용자가 올린 영상에는 자막 파일이 없어 빈 트랙만 둠. */}
              <track kind="captions" />
            </video>
          ) : (
            current && (
              <img
                src={current.src}
                alt={current.name}
                className={cn(
                  "max-h-full max-w-full object-contain",
                  mediaZoom,
                )}
              />
            )
          )}
          {count > 1 && (
            <>
              <ArrowButton
                label={prevLabel}
                onClick={() => move(-1)}
                className="left-4 tablet:left-5 desktop:left-6"
              >
                <ArrowLeft />
              </ArrowButton>
              <ArrowButton
                label={nextLabel}
                onClick={() => move(1)}
                className="right-4 tablet:right-5 desktop:right-6"
              >
                <ArrowRight />
              </ArrowButton>
            </>
          )}
        </div>
        {/* justify-center-safe: MO 에서 썸네일이 넘치면 시작 정렬로 바뀌어 왼쪽이 잘리지 않고 스크롤됨. */}
        {count > 1 && (
          <ul className="flex justify-center-safe gap-1 overflow-x-auto pt-4 pb-6 tablet:pb-7 desktop:pb-8">
            {items.map((item, itemIndex) => (
              <li key={`${item.src}-${itemIndex}`}>
                <button
                  type="button"
                  aria-label={item.name}
                  aria-current={itemIndex === index}
                  onClick={() => change(itemIndex)}
                  className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FileThumbnail
                    size="md"
                    type={item.type}
                    src={item.type === "image" ? item.src : undefined}
                    videoSrc={item.type === "video" ? item.src : undefined}
                    alt=""
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ArrowButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-4",
        className,
      )}
    >
      {children}
    </button>
  );
}
