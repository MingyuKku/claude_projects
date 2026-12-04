import {
  createRichTextExtensions,
  EditorContent,
  useEditor,
} from "@/shared/lib/rich-text";

import { RICH_TEXT_CONTENT_CLASS_NAME } from "./class-names";

import type { RichTextDoc } from "@/shared/lib/rich-text";

/** 서식 원본을 작성한 모양 그대로 읽기 전용으로 보임(목록·링크·체크리스트 모양은 편집기와 같음). */
export function RichTextView({
  doc,
  label,
}: {
  doc: RichTextDoc;
  /** 화면 읽기 프로그램이 읽을 이름(예: 항목 이름). */
  label: string;
}) {
  const editor = useEditor(
    {
      extensions: createRichTextExtensions({}),
      content: doc,
      editable: false,
      // tiptap 기본 역할(textbox)이면 이름 없는 입력칸으로 읽혀서 읽기 전용 문서로 바꿈.
      editorProps: { attributes: { role: "document", "aria-label": label } },
    },
    [doc, label],
  );
  return (
    <EditorContent editor={editor} className={RICH_TEXT_CONTENT_CLASS_NAME} />
  );
}
