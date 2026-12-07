import {
  Ellipsis,
  Heart,
  MessageCircleMore,
  Play,
  RotateCw,
  Share2,
  ThumbsUp,
} from "lucide-react";

import playIcon from "@/shared/assets/img/chat/play.svg";
import facebookIcon from "@/shared/assets/img/sns/facebook.svg";
import instagramIcon from "@/shared/assets/img/sns/instagram.svg";
import naverIcon from "@/shared/assets/img/sns/naver.svg";
import tiktokIcon from "@/shared/assets/img/sns/tiktok.svg";
import xIcon from "@/shared/assets/img/sns/x.svg";
import youtubeIcon from "@/shared/assets/img/sns/youtube.svg";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

// Figma Card SNS 카드 frame(7301:113481): 플랫폼별 게시물 카드(304 × 440).
// Instagram = 머리글·이미지·지표·본문, Youtube·Tiktok = 이미지가 위, Naver·X = 글이 위·이미지가 아래,
// Facebook = 글·이미지·지표. Naver·X·Facebook은 글만 있는 게시물이 있어 이미지가 없으면 글이 이미지 자리까지 채움.
export type SnsPlatform =
  "instagram" | "youtube" | "tiktok" | "naver" | "x" | "facebook";

const SNS_ICON_SRC: Record<SnsPlatform, string> = {
  instagram: instagramIcon,
  youtube: youtubeIcon,
  tiktok: tiktokIcon,
  naver: naverIcon,
  x: xIcon,
  facebook: facebookIcon,
};

/** 플랫폼 로고(기본 24px). 장식이 아니면 alt를 넘김. */
export function SnsIcon({
  platform,
  alt = "",
  className,
}: {
  platform: SnsPlatform;
  alt?: string;
  className?: string;
}) {
  return (
    <img
      src={SNS_ICON_SRC[platform]}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      className={cn("size-6 shrink-0", className)}
    />
  );
}

export interface SnsPostMetrics {
  views?: ReactNode;
  likes?: ReactNode;
  comments?: ReactNode;
  reposts?: ReactNode;
}

interface SnsPostCardProps extends Omit<ComponentProps<"article">, "title"> {
  platform: SnsPlatform;
  author: ReactNode;
  /** Youtube·Naver의 굵은 한 줄 제목 */
  title?: ReactNode;
  text?: ReactNode;
  /** Naver·X·Facebook은 없으면 이미지 칸을 그리지 않음. */
  imageSrc?: string;
  imageAlt: string;
  isVideo?: boolean;
  metrics: SnsPostMetrics;
  date: ReactNode;
  /** Instagram 머리글의 더보기 버튼 */
  menuLabel?: string;
  onClickMenu?: () => void;
  /** Instagram 머리글 높이 등(기본 60: 더보기 버튼 기준). */
  headerClassName?: string;
}

const MEDIA_FIRST: SnsPlatform[] = ["youtube", "tiktok"];

// 이미지가 없으면 글이 카드 높이를 채우는 줄 수. 줄 높이가 MO 16·TAB 이상 20이라 기기별로 다르고,
// Facebook은 지표 줄이 더 높고 Naver는 제목 줄만큼 적음.
const TEXT_ONLY_CLAMP = {
  facebook: "line-clamp-21 tablet:line-clamp-17",
  withTitle: "line-clamp-20 tablet:line-clamp-16",
  default: "line-clamp-22 tablet:line-clamp-17",
};

function getTextClampClassName(
  platform: SnsPlatform,
  hasMedia: boolean,
  hasTitle: boolean,
) {
  if (hasMedia) return "line-clamp-3";
  if (platform === "facebook") return TEXT_ONLY_CLAMP.facebook;
  return hasTitle ? TEXT_ONLY_CLAMP.withTitle : TEXT_ONLY_CLAMP.default;
}

export function SnsPostCard({
  platform,
  author,
  title,
  text,
  imageSrc,
  imageAlt,
  isVideo = false,
  metrics,
  date,
  menuLabel,
  onClickMenu,
  headerClassName,
  className,
  ...props
}: SnsPostCardProps) {
  const authorLine = (
    <div className="flex items-center gap-2">
      <SnsIcon platform={platform} className="size-5" />
      <span className="ds-text-sm-5-semibold text-foreground">{author}</span>
    </div>
  );
  const media = imageSrc && (
    <PostMedia src={imageSrc} alt={imageAlt} isVideo={isVideo} />
  );
  const meta = <PostMeta platform={platform} metrics={metrics} date={date} />;
  const titleLine = title && (
    <p className="truncate ds-text-lg-7-semibold text-foreground">{title}</p>
  );

  return (
    <article
      className={cn(
        "flex h-110 w-76 flex-col overflow-hidden rounded-md border bg-card",
        className,
      )}
      {...props}
    >
      {platform === "instagram" && (
        <>
          <div
            className={cn(
              "flex h-15 shrink-0 items-center justify-between px-4 tablet:px-5",
              headerClassName,
            )}
          >
            {authorLine}
            {menuLabel && (
              <Button
                variant="ghost-foreground"
                size="icon-sm"
                aria-label={menuLabel}
                onClick={onClickMenu}
              >
                <Ellipsis aria-hidden />
              </Button>
            )}
          </div>
          {media}
          <div className="px-4 pt-3 tablet:px-5">{meta}</div>
          <p className="px-4 pt-2.5 pb-4 ds-text-sm-5-normal text-foreground tablet:px-5 tablet:pb-5">
            {text}
          </p>
        </>
      )}

      {MEDIA_FIRST.includes(platform) && (
        <>
          {media}
          <div className="flex flex-col gap-1.5 px-4 pt-3 pb-4 tablet:px-5 tablet:pb-5">
            {authorLine}
            {titleLine}
            {text && (
              <p className="ds-text-sm-5-normal text-foreground">{text}</p>
            )}
            {meta}
          </div>
        </>
      )}

      {(platform === "naver" || platform === "x") && (
        <>
          <div
            className={cn(
              "flex min-h-0 flex-col gap-1.5 px-4 pt-4 pb-2.5 tablet:px-5",
              !media && "flex-1",
            )}
          >
            {authorLine}
            {titleLine}
            {text && (
              <p
                className={cn(
                  "ds-text-sm-5-normal text-foreground",
                  getTextClampClassName(
                    platform,
                    Boolean(media),
                    Boolean(title),
                  ),
                )}
              >
                {text}
              </p>
            )}
          </div>
          <div className="px-4 pb-3 tablet:px-5">{meta}</div>
          {media}
        </>
      )}

      {platform === "facebook" && (
        <>
          <div
            className={cn(
              "flex min-h-0 flex-col gap-1.5 px-4 pt-4 pb-2.5 tablet:px-5",
              !media && "flex-1",
            )}
          >
            {authorLine}
            {text && (
              <p
                className={cn(
                  "ds-text-sm-5-normal text-foreground",
                  getTextClampClassName(platform, Boolean(media), false),
                )}
              >
                {text}
              </p>
            )}
          </div>
          {media}
          <div className="mt-auto px-4 pt-3 pb-2 tablet:px-5 tablet:pb-3">
            {meta}
          </div>
        </>
      )}
    </article>
  );
}

function PostMedia({
  src,
  alt,
  isVideo,
}: {
  src: string;
  alt: string;
  isVideo: boolean;
}) {
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-muted">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="size-full object-cover"
      />
      {isVideo && (
        <img
          src={playIcon}
          alt=""
          aria-hidden
          className="absolute top-1/2 left-1/2 size-15 -translate-1/2"
        />
      )}
    </div>
  );
}

function PostMeta({
  platform,
  metrics,
  date,
}: {
  platform: SnsPlatform;
  metrics: SnsPostMetrics;
  date: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between ds-text-xs-4-normal text-muted-foreground">
      <SnsMetricList platform={platform} metrics={metrics} />
      <span>{date}</span>
    </div>
  );
}

interface SnsMetricListProps {
  platform: SnsPlatform;
  metrics: SnsPostMetrics;
}

// Youtube·Tiktok의 좋아요는 thumbs-up, 나머지는 heart 아이콘. Facebook 공유는 share-2.
export function SnsMetricList({ platform, metrics }: SnsMetricListProps) {
  const items: { id: string; icon: LucideIcon; value?: ReactNode }[] = [
    { id: "views", icon: Play, value: metrics.views },
    {
      id: "likes",
      icon: MEDIA_FIRST.includes(platform) ? ThumbsUp : Heart,
      value: metrics.likes,
    },
    { id: "comments", icon: MessageCircleMore, value: metrics.comments },
    {
      id: "reposts",
      icon: platform === "facebook" ? Share2 : RotateCw,
      value: metrics.reposts,
    },
  ];

  return (
    <ul className="flex items-center gap-3 ds-text-xs-4-normal text-muted-foreground">
      {items
        .filter((item) => item.value != null)
        .map(({ id, icon: Icon, value }) => (
          <li key={id} className="flex items-center gap-1">
            <Icon aria-hidden className="size-4" />
            {value}
          </li>
        ))}
    </ul>
  );
}
