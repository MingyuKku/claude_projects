import { ChevronLeft } from "lucide-react";

import {
  LoadError,
  focusOnMount,
  useCreatorFeedDetail,
} from "@/entities/creator";
import { SubHeader } from "@/shared/components/app-header";
import { SnsIcon, SnsMetricList } from "@/shared/components/cards";
import { EmptyState } from "@/shared/components/empty-state";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";

import { formatPostDate, getPostMetrics, splitHashtags } from "../lib/feed";
import { PostComments } from "./PostComments";
import { PostMediaGallery } from "./PostMediaGallery";
import { TabLoading } from "./TabStatus";

import type { CreatorFeedScope, CreatorFeedTarget } from "@/entities/creator";
import type { SnsPlatform } from "@/shared/components/cards";

interface PostDetailProps {
  /** 목록에서 누른 게시물. 상세 응답에 제목이 없어(B-36) 블로그 제목은 목록 값을 씀(사용자 12-04). */
  target: CreatorFeedTarget & { title?: string | null };
  platformCode: SnsPlatform;
  author: string;
  onClickBack: () => void;
  /** 캠페인 결과의 최근 포스팅이면 그 캠페인·크리에이터. */
  scope?: CreatorFeedScope;
}

// 서버 값이라 http(s)일 때만 링크로 씀.
const WEB_URL = /^https?:\/\//i;
const AUTHOR_CLASS_NAME =
  "flex min-w-0 items-center gap-2 ds-text-sm-5-semibold text-foreground";

// PC는 미디어와 글이 나란히 같은 높이이고 글만 안에서 스크롤함. TAB·MO는 위아래로 이어짐.
export function PostDetail({
  target,
  platformCode,
  author,
  onClickBack,
  scope,
}: PostDetailProps) {
  const { t } = useTranslation("widgets/creator-detail");
  const { post, isLoading, isError, reload } = useCreatorFeedDetail(
    target,
    scope,
  );

  function renderBody() {
    if (isError) return <LoadError onClickRetry={() => void reload()} />;
    if (isLoading || !post) return <TabLoading className="h-160 w-full" />;

    const { text, hashtags } = splitHashtags(post.content);
    const authorLabel = (
      <>
        <SnsIcon platform={platformCode} className="size-5" />
        <span className="truncate">{author}</span>
      </>
    );
    return (
      <div className="flex flex-col ds-gap-5 desktop:h-160 desktop:flex-row">
        {post.mediaUrls.length > 0 ? (
          <PostMediaGallery urls={post.mediaUrls} isVideo={post.isVideo} />
        ) : (
          // 시안: 이미지가 없으면 PC만 빈 칸에 안내를 두고, TAB·MO는 칸을 뺌.
          <section
            aria-label={t("feed.media")}
            className="hidden flex-1 items-center justify-center rounded-lg border bg-background desktop:flex"
          >
            <EmptyState type="no-image" title={t("feed.noImage")} />
          </section>
        )}
        <section className="flex min-w-0 flex-col rounded-lg border bg-background desktop:flex-1">
          <header className="flex h-15 shrink-0 items-center justify-between border-b ds-px-5">
            {WEB_URL.test(target.articleUrl) ? (
              <a
                href={target.articleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  AUTHOR_CLASS_NAME,
                  "rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                )}
              >
                {authorLabel}
              </a>
            ) : (
              <p className={AUTHOR_CLASS_NAME}>{authorLabel}</p>
            )}
            <time
              dateTime={post.articleDate ?? undefined}
              className="ds-text-xs-4-normal text-muted-foreground"
            >
              {formatPostDate(post.articleDate)}
            </time>
          </header>
          <div className="shrink-0 ds-px-5 py-3.5">
            <SnsMetricList
              platform={platformCode}
              metrics={getPostMetrics(post)}
            />
          </div>
          <ScrollPanel
            className="flex-1"
            contentClassName="flex flex-col ds-gap-4 ds-px-5 ds-pb-5"
          >
            <div className="flex flex-col ds-gap-3">
              {platformCode === "naver" && target.title && (
                <h4 className="ds-text-lg-7-semibold wrap-anywhere text-foreground">
                  {target.title}
                </h4>
              )}
              {text && (
                <p className="ds-text-sm-5-normal wrap-anywhere whitespace-pre-line text-foreground">
                  {text}
                </p>
              )}
              {hashtags.length > 0 && (
                <p className="flex flex-wrap gap-x-2 gap-y-1 ds-text-sm-5-normal text-primary">
                  {hashtags.map((tag, index) => (
                    <span key={`${tag}-${index}`}>{tag}</span>
                  ))}
                </p>
              )}
            </div>
            <Separator />
            <PostComments
              target={target}
              count={post.commentCount}
              scope={scope}
            />
          </ScrollPanel>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col tablet:gap-3">
      <SubHeader
        className="-mx-4 h-15 w-auto border-b-0 tablet:mx-0"
        title={
          <>
            <Button
              ref={focusOnMount}
              variant="outline-foreground"
              size="icon-sm"
              aria-label={t("feed.back")}
              onClick={onClickBack}
            >
              <ChevronLeft />
            </Button>
            <h3 className="truncate max-tablet:-ml-1">{t("feed.back")}</h3>
          </>
        }
      />
      {renderBody()}
    </div>
  );
}
