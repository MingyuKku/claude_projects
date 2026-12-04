import { MAX_INDENT, normalizeLinkHref } from "@/shared/lib/rich-text";

import type { Editor, TextAlignment } from "@/shared/lib/rich-text";

/** 광고주 v2 원고 편집기 글꼴 목록(v2에 남은 시험 값 qweqwe는 뺌, 사용자 2026-12-03). 원고에 이미 있는 다른 글꼴은 선택칸에 그대로 보임. */
export const FONTS = ["Arial", "Arial Black", "Georgia", "Impact"];
/** 글자 크기(px). 인플루언서 앱 element-tiptap FontSize 기본 목록과 같음(REQ-14-0111, 사용자 2026-12-03). */
export const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72];
/** 인플루언서 앱이 읽는 제목은 H1~H4. */
export const HEADING_LEVELS = [1, 2, 3, 4] as const;
// element-tiptap 1과 같은 규칙: 들여쓰기는 가장 바깥 문단·제목·인용에만(목록 안은 안 함),
// 정렬은 문단·제목·목록 항목에(목록 항목이면 그 안 문단에는 안 붙임).
const INDENT_TYPES = ["paragraph", "heading", "blockquote"];
const ALIGN_TYPES = ["paragraph", "heading", "listItem", "taskItem"];
const LIST_TYPES = ["bulletList", "orderedList", "taskList"];
const LIST_ITEM_TYPES = ["listItem", "taskItem"];
export const DEFAULT = "default";

/**
 * 명세(REQ-14-0111)에 없는 서식을 만드는 tiptap 기본 단축키(취소선 Mod-Shift-S, 인용 Mod-Shift-B, 체크리스트
 * Mod-Shift-9, 제목 5·6 Mod-Alt-5·6). 툴바에 없는 서식은 키보드로도 못 만들게 막음.
 */
export function isUnlistedFormatShortcut(event: KeyboardEvent) {
  if (!event.metaKey && !event.ctrlKey) return false;
  if (event.shiftKey && ["KeyS", "KeyB", "Digit9"].includes(event.code))
    return true;
  return event.altKey && ["Digit5", "Digit6"].includes(event.code);
}

export function selectState({ editor }: { editor: Editor }) {
  const listItem = LIST_ITEM_TYPES.find((type) => editor.isActive(type));
  const textBlock = editor.isActive("heading") ? "heading" : "paragraph";
  const alignBlock = editor.getAttributes(listItem ?? textBlock);
  const indentBlock = editor.getAttributes(
    editor.isActive("blockquote") ? "blockquote" : textBlock,
  );
  // 원고에 이미 있는 제목 5·6도 그 단계로 보이게(선택칸은 목록 밖 단계를 따로 보여 줌).
  const heading = editor.isActive("heading")
    ? (editor.getAttributes("heading").level as number | undefined)
    : undefined;
  return {
    fontSize:
      (editor.getAttributes("textStyle").fontSize as string | undefined) ??
      null,
    font:
      (editor.getAttributes("textStyle").fontFamily as string | undefined) ??
      null,
    heading: heading ? String(heading) : DEFAULT,
    color:
      (editor.getAttributes("textStyle").color as string | undefined) ?? null,
    highlight:
      (editor.getAttributes("textStyle").backgroundColor as
        string | undefined) ?? null,
    href: (editor.getAttributes("link").href as string | undefined) ?? null,
    align: (alignBlock.textAlign as TextAlignment | null) ?? "left",
    indent: Number(indentBlock.indent) || 0,
    /** 목록 안에서는 들여쓰기가 없음(element-tiptap과 같음). */
    canIndent: listItem === undefined,
    marks: {
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      taskList: editor.isActive("taskList"),
      blockquote: editor.isActive("blockquote"),
    },
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
  };
}

/** 고른 범위의 블록 속성을 바꿈. match가 true인 블록을 바꾸고, descend가 false면 그 안으로 들어가지 않음. */
function updateBlocks(
  editor: Editor,
  match: (type: string) => boolean,
  attrs: (current: Record<string, unknown>) => Record<string, unknown>,
  descend: (type: string, isMatched: boolean) => boolean,
) {
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const { from, to } = tr.selection;
      tr.doc.nodesBetween(from, to, (node, pos) => {
        const type = node.type.name;
        const isMatched = match(type);
        if (isMatched)
          tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            ...attrs(node.attrs),
          });
        return descend(type, isMatched);
      });
      return true;
    })
    .run();
}

/** 들여쓰기 한 칸 더하거나 뺌(0~MAX_INDENT). */
export function changeIndent(editor: Editor, delta: 1 | -1) {
  updateBlocks(
    editor,
    (type) => INDENT_TYPES.includes(type),
    (current) => ({
      indent: Math.min(
        Math.max((Number(current.indent) || 0) + delta, 0),
        MAX_INDENT,
      ),
    }),
    (type, isMatched) => !isMatched && !LIST_TYPES.includes(type),
  );
}

/** 정렬. 왼쪽은 속성을 지움(element-tiptap은 왼쪽을 쓰지 않음). */
export function setAlignment(editor: Editor, align: TextAlignment) {
  updateBlocks(
    editor,
    (type) => ALIGN_TYPES.includes(type),
    () => ({ textAlign: align === "left" ? null : align }),
    (type, isMatched) => !(isMatched && LIST_ITEM_TYPES.includes(type)),
  );
}

/**
 * 링크 창 적용(공통 서식 에디터와 같음). 비우면 링크를 지우고, 고른 글자가 없고 링크 밖이면
 * 주소 글자를 링크로 넣음(빈 범위에는 링크를 걸 수 없어 아무것도 안 생기므로). 주소가 틀리면 false.
 */
export function applyLink(editor: Editor, input: string) {
  const chain = editor.chain().focus();
  if (!input.trim()) return chain.extendMarkRange("link").unsetLink().run();
  const href = normalizeLinkHref(input);
  if (!href) return false;
  if (editor.state.selection.empty && !editor.isActive("link"))
    return chain
      .insertContent({
        type: "text",
        text: href,
        marks: [{ type: "link", attrs: { href } }],
      })
      .run();
  return chain.extendMarkRange("link").setLink({ href }).run();
}
