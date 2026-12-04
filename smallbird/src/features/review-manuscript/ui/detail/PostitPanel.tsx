import { Copy, Plus, X } from "lucide-react";
import { tryit } from "radash";
import { useState } from "react";
import { toast } from "sonner";

import {
  createPostit,
  deletePostit,
  updatePostit,
  usePostits,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { TrashIcon } from "@/shared/components/icons";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { TextField } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import type { Postit } from "@/entities/campaign-progress";

const POSTIT_MEMO_MAX_LENGTH = 300;

interface PostitPanelProps {
  campaignIdx: number;
  onClose: () => void;
  /** TAB·MO: 머리줄·테두리 없이(위 화면이 [< 응대 메모 관리]를 그림). */
  isPlain?: boolean;
  className?: string;
}

// 응대 메모 관리(포스트잇, 계정 전체 공용). 제목·내용은 칸을 벗어날 때 저장하고, 내용은 복사해 대화에 붙여 씀.
export function PostitPanel({
  campaignIdx,
  onClose,
  isPlain = false,
  className,
}: PostitPanelProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const { postits, error, mutate } = usePostits(campaignIdx);
  // 생성 요청 중 다시 눌러 빈 메모가 여러 개 생기지 않게 막음.
  const [isCreating, setIsCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function run(action: () => Promise<void>) {
    const [actionError] = await tryit(action)();
    if (actionError) toast.error(t("detail.failed"));
    await mutate();
    return !actionError;
  }

  async function add() {
    setIsCreating(true);
    const isDone = await run(() =>
      createPostit(campaignIdx, { title: "", memo: "" }),
    );
    setIsCreating(false);
    if (isDone) toast(t("postit.added"));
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
            size="icon-lg"
            aria-label={tCommon("action.close")}
            onClick={onClose}
          >
            <X />
          </Button>
        </header>
      )}
      <ScrollPanel className="flex-1" contentClassName="flex flex-col">
        <div className="p-5">
          <Button
            variant="outline"
            className="w-full"
            disabled={isCreating}
            onClick={() => void add()}
          >
            <Plus />
            {t("postit.add")}
          </Button>
        </div>
        {error && !postits ? (
          <LoadError onClickRetry={() => void mutate()} />
        ) : (
          <div
            // MO 시안: 좌우 16·아래 24, TAB 시안: 둘레 20.
            className={cn(
              "flex flex-col gap-6",
              isPlain ? "px-4 pb-6 tablet:px-5 tablet:pb-5" : "px-5",
            )}
          >
            {postits?.map((postit) => (
              <PostitCard
                key={postit.memoId}
                postit={postit}
                onSave={(next) =>
                  void run(() => updatePostit(campaignIdx, postit.memoId, next))
                }
                onDelete={() => setDeletingId(postit.memoId)}
              />
            ))}
          </div>
        )}
      </ScrollPanel>
      <AlertDialog
        open={deletingId !== null}
        onOpenChange={(isOpen) => !isOpen && setDeletingId(null)}
      >
        <AlertDialogContent className="p-6">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("postit.deleteDialog.title")}
            </AlertDialogTitle>
            <AlertDialogDescription className="leading-6">
              {t("postit.deleteDialog.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline-foreground">
              {tCommon("action.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              destructive
              onClick={() => {
                if (deletingId === null) return;
                const memoId = deletingId;
                void run(() => deletePostit(campaignIdx, memoId));
              }}
            >
              {t("postit.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function PostitCard({
  postit,
  onSave,
  onDelete,
}: {
  postit: Postit;
  onSave: (next: { title: string; memo: string }) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation("features/review-manuscript");
  const [title, setTitle] = useState(postit.title);
  const [memo, setMemo] = useState(postit.memo);
  const saveIfChanged = () => {
    if (title !== postit.title || memo !== postit.memo) onSave({ title, memo });
  };

  // 칸에 쓴 지금 글을 복사함(저장이 끝나기 전에 눌러도 고친 글이 감).
  async function copy() {
    const [error] = await tryit(() => navigator.clipboard.writeText(memo))();
    if (error) {
      toast.error(t("postit.copyFailed"));
      return;
    }
    toast(t("postit.copied"));
  }

  return (
    <article className="flex flex-col gap-2">
      <Input
        value={title}
        aria-label={t("postit.titlePlaceholder")}
        placeholder={t("postit.titlePlaceholder")}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={saveIfChanged}
      />
      <TextField
        variant="count"
        isWide
        value={memo}
        maxLength={POSTIT_MEMO_MAX_LENGTH}
        aria-label={t("postit.memoPlaceholder")}
        placeholder={t("postit.memoPlaceholder")}
        onChange={(event) => setMemo(event.target.value)}
        onBlur={saveIfChanged}
      />
      <div className="flex gap-2">
        <Button
          variant="outline-foreground"
          size="xs"
          className="flex-1"
          onClick={onDelete}
        >
          <TrashIcon />
          {t("postit.delete")}
        </Button>
        <Button
          variant="outline"
          size="xs"
          className="flex-1"
          onClick={() => void copy()}
        >
          <Copy />
          {t("postit.copy")}
        </Button>
      </div>
    </article>
  );
}
