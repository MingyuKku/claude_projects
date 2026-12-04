// 서식 에디터(tiptap)는 이 폴더에서만 직접 임포트함. 라이브러리를 바꿀 때 여기만 고침.
export {
  docToPlainText,
  normalizeRichTextDoc,
  plainTextLength,
  plainTextToDoc,
} from "./plain-text";
export type { RichTextDoc } from "./plain-text";
export {
  bypassPlainTextLimit,
  createRichTextExtensions,
  normalizeLinkHref,
} from "./extensions";
export { docToHtml } from "./html";
export { richTextDocSchema } from "./schema";
export { RICH_TEXT_COLOR_ROWS } from "./palette";
export {
  createElementTiptapExtensions,
  MAX_INDENT,
} from "./element-tiptap-compat";
export type { TextAlignment } from "./element-tiptap-compat";
export { EditorContent, useEditor, useEditorState } from "@tiptap/react";
export { Editor } from "@tiptap/react";
