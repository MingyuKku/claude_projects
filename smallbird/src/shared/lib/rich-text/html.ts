import { generateHTML } from "@tiptap/react";

import { createRichTextExtensions } from "./extensions";

import type { RichTextDoc } from "./plain-text";

let extensions: ReturnType<typeof createRichTextExtensions> | null = null;

/**
 * 서버에 함께 보내는 표시용 HTML(API 요구 명세 A-5.6 `…Html`). 에디터와 같은 확장으로 만들어 원본(JSON)과 같은 내용임.
 * 서버가 허용 목록으로 한 번 더 정리하므로 여기서 따로 거르지 않음.
 */
export function docToHtml(doc: RichTextDoc | null) {
  if (!doc) return null;
  extensions ??= createRichTextExtensions({});
  return generateHTML(doc, extensions);
}
