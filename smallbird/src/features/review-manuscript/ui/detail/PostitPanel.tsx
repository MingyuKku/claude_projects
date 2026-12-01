import { Plus, Send, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  createPostit,
  deletePostit,
  updatePostit,
  usePostits,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { fieldTextareaClassName } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Avatar, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import type { Postit } from "@/entities/campaign-progress";

interface PostitPanelProps {
  campaignIdx: number;
  myName: string;
  /** "메모 전송": 대화 입력창에 넣음. 편집기에서 열면 없음(시안: 메시지 추가 미노출). */
  onSend?: (text: string) => void;
  onClose: () => void;
  /** TAB·MO: 머리줄·테두리 없이(위 화면이 [< 응대 메모 관리]를 그림). */
  isPlain?: boolean;
  className?: string;
}

// 응대 메모 관리(포스트잇, 계정 전체 공용). 제목·내용은 칸을 벗어날 때 저장함.
export function PostitPanel({
  campaignIdx,
  myName,
  onSend,
  onClose,
  isPlain = false,
  className,
}: PostitPanelProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const { postits, error, mutate } = usePostits(campaignIdx);
  // 생성 요청 중 다시 눌러 빈 메모가 여러 개 생기지 않게 막음.
  const [isCreating, setIsCreating] = useState(false);

  async function run(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      toast.error(t("detail.failed"));
    } finally {
      await mutate();
    }
  }

  return (
    <section
      aria-label={t("postit.title")}
      className={cn(
        "flex min-h-0 flex-col overflow-hidden bg-background",
        !isPlain && "rounded-lg border",
        className,
      )}
    >
      {!isPlain && (
        <header className="flex h-15 shrink-0 items-center justify-between gap-2 border-b py-1.5 pr-2 pl-5">
          <h3 className="ds-text-base-none-semibold">{t("postit.title")}</h3>
          <Button
            variant="ghost-foreground"
            size="icon"
            aria-label={tCommon("action.close")}
            onClick={onClose}
          >
            <X />
          </Button>
        </header>
      )}
      <ScrollPanel
        className="flex-1"
        // MO 시안: 추가 버튼 여백 20, 카드 목록 좌우 16·아래 24·카드 사이 24·카드 테두리 없음.
        contentClassName={cn("flex flex-col", isPlain ? "pb-6" : "gap-4 p-5")}
      >
        <div className={cn(isPlain && "p-5")}>
          <Button
            variant="outline"
            className="w-full"
            disabled={isCreating}
            onClick={() => {
              setIsCreating(true);
              void run(() =>
                createPostit(campaignIdx, { title: "", memo: "" }),
              ).finally(() => setIsCreating(false));
            }}
          >
            <Plus />
            {t("postit.add")}
          </Button>
        </div>
        {error && !postits ? (
          <LoadError onClickRetry={() => void mutate()} />
        ) : (
          <div
            className={cn("flex flex-col", isPlain ? "gap-6 px-4" : "gap-4")}
          >
            {postits?.map((postit) => (
              <PostitCard
                key={postit.memoId}
                postit={postit}
                myName={myName}
                isPlain={isPlain}
                onSave={(next) =>
                  void run(() => updatePostit(campaignIdx, postit.memoId, next))
                }
                onDelete={() =>
                  void run(() => deletePostit(campaignIdx, postit.memoId))
                }
                onSend={onSend}
              />
            ))}
          </div>
        )}
      </ScrollPanel>
    </section>
  );
}

function PostitCard({
  postit,
  myName,
  isPlain,
  onSave,
  onDelete,
  onSend,
}: {
  postit: Postit;
  myName: string;
  isPlain: boolean;
  onSave: (next: { title: string; memo: string }) => void;
  onDelete: () => void;
  /** 칸에 쓴 지금 글을 넘김(저장이 끝나기 전에 눌러도 고친 글이 감). */
  onSend?: (memo: string) => void;
}) {
  const { t } = useTranslation("features/review-manuscript");
  const [title, setTitle] = useState(postit.title);
  const [memo, setMemo] = useState(postit.memo);
  const saveIfChanged = () => {
    if (title !== postit.title || memo !== postit.memo) onSave({ title, memo });
  };

  return (
    <article
      className={cn("flex flex-col gap-3", !isPlain && "rounded-lg border p-4")}
    >
      <div className="flex items-center gap-2">
        <Avatar size="xs">
          <AvatarPlaceholder />
        </Avatar>
        <p className="min-w-0 flex-1 truncate ds-text-sm-none-semibold">
          {myName}
        </p>
        <Button
          variant="outline-foreground"
          size="xs"
          // 눌러도 칸 포커스를 빼지 않아, 고친 글 저장(onBlur)과 삭제가 함께 나가지 않게 함.
          onMouseDown={(event) => event.preventDefault()}
          onClick={onDelete}
        >
          <Trash2 />
          {t("postit.delete")}
        </Button>
        {onSend && (
          <Button
            variant="outline"
            size="xs"
            disabled={!memo}
            onClick={() => onSend(memo)}
          >
            <Send />
            {t("postit.send")}
          </Button>
        )}
      </div>
      <Input
        value={title}
        aria-label={t("postit.titlePlaceholder")}
        placeholder={t("postit.titlePlaceholder")}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={saveIfChanged}
      />
      <textarea
        value={memo}
        aria-label={t("postit.memoPlaceholder")}
        placeholder={t("postit.memoPlaceholder")}
        onChange={(event) => setMemo(event.target.value)}
        onBlur={saveIfChanged}
        className={cn(
          fieldTextareaClassName,
          "h-25 rounded-md border px-3 py-2.5",
        )}
      />
    </article>
  );
}
