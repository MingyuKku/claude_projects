import { useEffect, useMemo } from "react";

import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import {
  createElementTiptapExtensions,
  EditorContent,
  useEditor,
} from "@/shared/lib/rich-text";
import { cn } from "@/shared/lib/utils";

import { SILENT_META } from "../../lib/body-media";
import { ManuscriptEditorToolbar } from "./ManuscriptEditorToolbar";
import { isUnlistedFormatShortcut } from "./toolbar-state";

import type { Editor } from "@/shared/lib/rich-text";
import type { RefObject } from "react";

// element-tiptap이 만든 서식(제목·인용·목록·체크리스트·구분선·이미지)은 에디터가 그리는 요소라 하위 선택자로 꾸밈.
const contentClassName = cn(
  "flex-1 ds-text-base-6-normal text-foreground outline-none",
  "[&_h1]:text-3xl [&_h2]:text-2xl [&_h3]:text-xl [&_h4]:text-lg [&_h1,&_h2,&_h3,&_h4]:font-semibold",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ol,&_ul]:pl-6",
  "[&_ul[data-type=todo_list]]:list-none [&_ul[data-type=todo_list]]:pl-0 [&_ul[data-type=todo_list]>li]:flex [&_ul[data-type=todo_list]>li]:gap-2 [&_ul[data-type=todo_list]>li>div]:flex-1",
  "[&_hr]:my-4 [&_hr]:border-border",
  "[&_a]:text-primary [&_a]:underline",
  "[&_[data-indent='1']]:pl-8 [&_[data-indent='2']]:pl-16 [&_[data-indent='3']]:pl-24 [&_[data-indent='4']]:pl-32 [&_[data-indent='5']]:pl-40 [&_[data-indent='6']]:pl-48 [&_[data-indent='7']]:pl-56",
  "[&_img]:inline-block [&_img]:max-w-full",
);

interface RichBodyProps {
  initial: string;
  /** 저장할 때 HTML을 꺼내도록 부모에 넘김. */
  editorRef: RefObject<Editor | null>;
  disabled: boolean;
  /** 본문이 바뀔 때. 빈 본문인지 같이 알려 줌(필수 검사). 이미지 짝·주소만 맞춘 갱신은 알리지 않음. */
  onChange: (isEmpty: boolean) => void;
  /** 편집기가 만들어졌을 때(본문 이미지에 서버 파일 짝짓기). */
  onCreate: (editor: Editor) => void;
  /** 툴바 "이미지·동영상 넣기"로 고른 파일. */
  onInsertMedia: (files: File[]) => void;
}

/** 네이버 블로그 본문: element-tiptap 1 HTML을 같은 모양으로 읽고 쓰는 서식 편집기. */
export function RichBody({
  initial,
  editorRef,
  disabled,
  onChange,
  onCreate,
  onInsertMedia,
}: RichBodyProps) {
  const { t } = useTranslation("features/review-manuscript");
  // 본문 이미지는 지우고 옮기고 새로 넣을 수 있음(사용자 2026-12-03, v2와 같음). 저장할 때 본문 순서대로
  // 서버 파일 목록도 맞춰 보냄(인플루언서 앱이 본문 n번째 이미지를 n번째 파일과 짝짓기 때문).
  const extensions = useMemo(() => createElementTiptapExtensions(), []);
  const editor = useEditor(
    {
      extensions,
      content: initial,
      // 명세에 없는 서식(취소선·인용·구분선·체크리스트·제목 5·6)은 자동 서식(`~~`·`> `·`---`·`[ ] `·`##### `)과
      // 단축키로도 못 만들게 막음. 원고에 이미 있는 그 서식은 그대로 보이고 저장됨. 붙여 넣은 주소의 링크는 둠.
      enableInputRules: false,
      enablePasteRules: ["link"],
      editorProps: {
        handleKeyDown: (_view, event) => isUnlistedFormatShortcut(event),
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": t("editor.body"),
          class: contentClassName,
        },
      },
      onCreate: ({ editor: created }) => onCreate(created),
      onUpdate: ({ editor: current, transaction }) => {
        if (transaction.getMeta(SILENT_META)) return;
        onChange(current.isEmpty);
      },
    },
    [extensions],
  );
  useEffect(() => {
    editorRef.current = editor;
  }, [editor, editorRef]);
  // 저장 중에는 본문도 잠금(저장 뒤 고친 표시가 지워져 그 사이 입력을 잃지 않게). 바꿔도 변경으로 알리지 않음.
  useEffect(() => {
    if (!editor || editor.isEditable === !disabled) return;
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
      {editor && (
        <ManuscriptEditorToolbar
          editor={editor}
          disabled={disabled}
          onInsertMedia={onInsertMedia}
        />
      )}
      {/* 바깥 칸들의 높이가 정해지지 않아 스크롤 칸의 100% 높이가 풀리지 않으므로, 스크롤 칸을 이 틀에 붙여 본문이 틀 안에서 스크롤되게 함 */}
      <ScrollPanel
        className="flex-1 [&>[data-slot=scroll-area-viewport]]:absolute [&>[data-slot=scroll-area-viewport]]:inset-0"
        contentClassName="flex flex-col px-6 py-4 tablet:px-8 tablet:py-6 desktop:px-12 desktop:py-10"
      >
        <EditorContent editor={editor} className="flex flex-1 flex-col" />
      </ScrollPanel>
    </div>
  );
}
