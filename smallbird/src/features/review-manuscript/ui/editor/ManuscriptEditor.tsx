import { WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  fetchManuscriptOriginalContent,
  useManuscriptDraft,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { TextField } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { getManuscriptFormat } from "../../lib/manuscript-format";
import { markChanges } from "../../lib/mark-changes";
import { useBodyMedia } from "../../model/use-body-media";
import { useMediaDraft } from "../../model/use-media-draft";
import { EditorFrame } from "./EditorFrame";
import { ManuscriptEditorDialogs } from "./ManuscriptEditorDialogs";
import { ManuscriptMediaEditor } from "./ManuscriptMediaEditor";
import { ManuscriptTitleField } from "./ManuscriptTitleField";
import { RichBody } from "./RichBody";
import { useEditorSave } from "./use-editor-save";

import type {
  ManuscriptDraft,
  ManuscriptDraftInput,
} from "@/entities/campaign-progress";
import type { Editor } from "@/shared/lib/rich-text";

interface ManuscriptEditorProps {
  campaignIdx: number;
  manuscriptMapId: number;
  /** 크리에이터 플랫폼(원고 목록 값). 블로그는 서식 편집기, 그 밖은 글자 입력칸. */
  platform: string | null;
  isEditing: boolean;
  layout: "desktop" | "tablet" | "mobile";
  onClickMemo: () => void;
  /** 편집기를 닫고 대화로 돌아감. */
  onClose: () => void;
  /** 고친 내용이 있는지(PC 드로어를 Esc·바깥 클릭으로 닫을 때 묻기 위해). */
  onDirtyChange?: (isDirty: boolean) => void;
  onChanged: () => void;
}

// 원고 수정 에디터(시안 PC 14597:280291·MO 281413): 플랫폼별 제목·본문 + 임시 저장·원고 수정 요청. 처음 읽은 원고로 한 번만 엶.
export function ManuscriptEditor(props: ManuscriptEditorProps) {
  const { draft, error, reload } = useManuscriptDraft(
    props.campaignIdx,
    props.manuscriptMapId,
  );
  if (error && !draft)
    return (
      <EditorFrame {...props} isDirty={false}>
        <LoadError onClickRetry={() => void reload()} />
      </EditorFrame>
    );
  if (!draft)
    return (
      <EditorFrame {...props} isDirty={false}>
        <div className="flex flex-col gap-6 px-4 pt-4 tablet:px-5 tablet:pb-5">
          <Skeleton className="h-17" />
          <Skeleton className="h-90 tablet:h-130" />
        </div>
      </EditorFrame>
    );
  return (
    <LoadedEditor
      {...props}
      initial={draft}
      // 자동 재조회를 꺼 두어, 저장한 값을 캐시에 넣어야 다시 열 때 저장 전 원고가 열리지 않음.
      onSavedDraft={(saved) =>
        void reload((prev) => prev && { ...prev, ...saved }, {
          revalidate: false,
        })
      }
    />
  );
}

function LoadedEditor({
  initial,
  onSavedDraft,
  ...props
}: ManuscriptEditorProps & {
  initial: ManuscriptDraft;
  onSavedDraft: (saved: Partial<ManuscriptDraft>) => void;
}) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  // 처음 읽은 원고로 한 번만 정함(플랫폼 값이 없으면 본문 모양으로).
  const [format] = useState(() =>
    getManuscriptFormat(props.platform, initial.content),
  );
  const hasTitle = format.kind !== "plain";
  const [title, setTitle] = useState(initial.title);
  const [text, setText] = useState(initial.content);
  const [isDirty, setIsDirty] = useState(false);
  // 이 편집에서 고치거나 임시 저장한 적이 있는지. 없으면 원고 수정 요청을 막음(시안 주석). 임시 저장해도 남음.
  const [hasChanges, setHasChanges] = useState(false);
  const markDirty = () => {
    setIsDirty(true);
    setHasChanges(true);
  };
  const [isSent, setIsSent] = useState(false);
  // 서식 본문이 비었는지(필수 *). 처음 값은 저장된 HTML에 글자나 이미지가 있는지로 봄.
  const [isRichEmpty, setIsRichEmpty] = useState(
    () =>
      !/<img/i.test(initial.content) &&
      initial.content.replace(/<[^>]*>/g, "").trim() === "",
  );
  const isBodyEmpty = format.kind === "rich" ? isRichEmpty : text.trim() === "";
  const { onDirtyChange } = props;
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
  const richRef = useRef<Editor | null>(null);
  const media = useMediaDraft(initial.media);
  const body = useBodyMedia();
  const changeMedia = (change: () => void) => {
    change();
    markDirty();
  };
  const saver = useEditorSave({
    campaignIdx: props.campaignIdx,
    manuscriptMapId: props.manuscriptMapId,
    isEditing: props.isEditing,
    onChanged: props.onChanged,
    onPersisted: onSavedDraft,
    persistMedia: async () => {
      const editor = richRef.current;
      if (format.kind !== "rich" || !editor) {
        await media.save(props.campaignIdx, props.manuscriptMapId, (synced) =>
          onSavedDraft({ media: synced }),
        );
        return;
      }
      // 블로그: 본문 이미지 순서가 곧 파일 목록. 올린 뒤 새 이미지 주소를 서버 주소로 바꿈.
      let left = 0;
      await media.save(
        props.campaignIdx,
        props.manuscriptMapId,
        (synced) => {
          left = body.applySynced(editor, synced);
          onSavedDraft({ media: synced });
        },
        body.collect(editor, media.serverMedia),
      );
      // 올린 파일을 서버 목록에서 못 찾으면 임시 주소가 본문에 남으므로 본문을 저장하지 않음.
      if (left > 0) throw new Error("uploaded body media not found");
    },
  });
  const current = (): ManuscriptDraftInput => {
    const content =
      format.kind === "rich"
        ? (richRef.current?.getHTML() ?? initial.content)
        : text;
    return hasTitle ? { title: title.trim(), content } : { content };
  };
  const isBusy = saver.pending !== null;

  /**
   * 수정 요청본: 블로그는 크리에이터가 마지막으로 제출한 원고와 비교해 지운 글자는 빨간 취소선, 추가한 글자는
   * 파란 글씨로 칠함(REQ-14-0110).
   */
  async function requestDraft(): Promise<ManuscriptDraftInput> {
    const draft = current();
    if (format.kind !== "rich") return draft;
    const original = await fetchManuscriptOriginalContent(
      props.campaignIdx,
      props.manuscriptMapId,
    );
    return { ...draft, content: markChanges(original, draft.content) };
  }

  async function handleInsertMedia(files: File[]) {
    const editor = richRef.current;
    if (!editor) return;
    const { invalid, failed } = await body.insert(editor, files);
    if (invalid > 0) toast.error(t("editor.media.mediaOnly"));
    if (failed > 0) toast.error(t("editor.media.videoFailed"));
  }

  async function handleSave() {
    if (!(await saver.save(current))) return;
    setIsDirty(false);
    toast(t("editor.toast.saved"));
  }

  async function handleRequest() {
    if (!(await saver.request(requestDraft, current))) return;
    setIsDirty(false);
    setIsSent(true);
  }

  return (
    <EditorFrame
      {...props}
      isDirty={isDirty}
      isSaving={saver.pending === "save"}
      onSave={() => void handleSave()}
      isBusy={isBusy}
    >
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col gap-4 px-4 pt-4 tablet:gap-5 tablet:px-5 desktop:gap-6"
      >
        {/* v2 순서: 글자 원고는 사진·동영상이 맨 위(유튜브·틱톡은 그 아래 제목). */}
        {format.kind !== "rich" && (
          <ManuscriptMediaEditor
            isVideoOnly={format.isVideoOnly}
            items={media.items}
            disabled={isBusy}
            onAdd={(files) => changeMedia(() => media.add(files))}
            onRemove={(key) => changeMedia(() => media.remove(key))}
            onMove={(key, delta) => changeMedia(() => media.move(key, delta))}
          />
        )}
        {hasTitle && (
          <ManuscriptTitleField
            value={title}
            disabled={isBusy}
            onChange={(value) => {
              setTitle(value);
              markDirty();
            }}
          />
        )}
        {/* contain: 긴 본문이 칸을 늘리지 않고 편집 칸 안에서 스크롤되게 함 */}
        <div className="flex min-h-97 flex-1 flex-col gap-2 [contain:size] tablet:min-h-130">
          <p className="ds-text-sm-5-medium">
            {t("editor.body")}
            <span className="ds-text-sm-5-semibold text-primary"> *</span>
          </p>
          {format.kind === "rich" ? (
            <RichBody
              initial={initial.content}
              editorRef={richRef}
              disabled={isBusy}
              onCreate={(editor) => body.bind(editor, initial.media)}
              onInsertMedia={(files) => void handleInsertMedia(files)}
              onChange={(isEmpty) => {
                setIsRichEmpty(isEmpty);
                markDirty();
              }}
            />
          ) : (
            <TextField
              variant="count"
              isWide
              aria-label={t("editor.body")}
              placeholder={t("editor.bodyPlaceholder")}
              value={text}
              maxLength={format.bodyMaxLength}
              className="flex-1"
              textareaClassName="h-auto flex-1"
              disabled={isBusy}
              onChange={(event) => {
                setText(event.target.value);
                markDirty();
              }}
            />
          )}
        </div>
      </ScrollPanel>
      <div className="flex shrink-0 gap-3 p-5">
        <Button
          variant="outline"
          className="flex-1 text-primary"
          onClick={() => toast(tCommon("status.comingSoon"))}
        >
          <WandSparkles />
          {t("editor.ai")}
        </Button>
        <Button
          className="flex-1"
          isLoading={saver.pending === "request"}
          disabled={
            isBusy ||
            !hasChanges ||
            isBodyEmpty ||
            (hasTitle && title.trim() === "")
          }
          onClick={() => void handleRequest()}
        >
          {t("editor.request")}
        </Button>
      </div>
      <ManuscriptEditorDialogs
        isSentOpen={isSent}
        onCloseSent={props.onClose}
      />
    </EditorFrame>
  );
}
