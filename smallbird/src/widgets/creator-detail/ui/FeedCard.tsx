import { SnsPostCard } from "@/shared/components/cards";
import { cn } from "@/shared/lib/utils";

import { formatPostDate, getPostMetrics } from "../lib/feed";

import type { CreatorFeedPost } from "@/entities/creator";
import type { SnsPlatform } from "@/shared/components/cards";

// 글만 있는 게시물이 있는 플랫폼. 이미지가 없으면 카드가 이미지 칸을 빼고 글로 채움.
const TEXT_FIRST_PLATFORMS: ReadonlySet<SnsPlatform> = new Set([
  "naver",
  "x",
  "facebook",
]);

// 인스타그램·유튜브·틱톡은 이미지·영상이 늘 있어 이미지가 없으면 회색 바탕만 보임.
const BLANK_IMAGE =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

interface FeedCardProps {
  post: CreatorFeedPost;
  platformCode: SnsPlatform;
  author: string;
  onClick: () => void;
}

export function FeedCard({
  post,
  platformCode,
  author,
  onClick,
}: FeedCardProps) {
  const { content } = post;
  const date = formatPostDate(post.articleDate);
  // 시안: 유튜브는 제목만 보임. 제목이 없으면(크롤링 게시물) 본문을 제목 자리에 보임.
  // 시안: 인스타그램·틱톡 본문은 2줄. 블로그·X·페이스북 줄 수는 카드가 정함.
  const isTitleOnly = platformCode === "youtube";
  const isTextFirst = TEXT_FIRST_PLATFORMS.has(platformCode);
  // 틱톡은 제목이 따로 없는데 서버가 본문과 같은 값을 title로 줌 → 시안대로 제목 줄을 그리지 않음(사용자 12-04).
  const title = isTitleOnly
    ? (post.title ?? content)
    : platformCode === "tiktok"
      ? undefined
      : post.title;

  return (
    <li className="relative">
      <SnsPostCard
        className="w-full"
        // 시안: 상세 최근 피드는 더보기 버튼이 없어 인스타그램 머리글이 48(위아래 14, 좌우 20).
        headerClassName="h-12"
        platform={platformCode}
        author={author}
        title={title}
        text={
          isTitleOnly ? undefined : (
            <span className={cn(!isTextFirst && "line-clamp-2")}>
              {content}
            </span>
          )
        }
        imageSrc={post.thumbnailUrl ?? (isTextFirst ? undefined : BLANK_IMAGE)}
        imageAlt=""
        isVideo={post.isVideo}
        metrics={getPostMetrics(post)}
        date={date}
      />
      <button
        type="button"
        aria-label={
          [title, isTitleOnly ? null : content, date]
            .filter(Boolean)
            .join(" ") || author
        }
        className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={onClick}
      />
    </li>
  );
}
