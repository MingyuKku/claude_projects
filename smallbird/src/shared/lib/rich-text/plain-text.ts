import { toPaletteColor } from "./palette";

import type { JSONContent } from "@tiptap/react";

/** 서식 에디터 문서(tiptap JSON). 서버에 원본으로 저장하는 값. */
export type RichTextDoc = JSONContent;

const INDENT = "  ";

// 링크 글자 뒤에 주소를 공백으로 띄워 붙임. 괄호로 감싸면 v2 광고주 미리보기 · 인플루언서 앱의 주소 정규식이
// 닫는 괄호까지 주소로 읽어 링크가 깨지므로, 주소 뒤도 공백이나 줄 끝으로 끝냄(API 요구 명세 A-5.6).
function inlineToText(nodes: JSONContent[] = []) {
  let text = "";
  let pendingUrlEnd = false;

  const append = (value: string) => {
    if (pendingUrlEnd && value && !/^\s/.test(value)) text += " ";
    pendingUrlEnd = false;
    text += value;
  };

  for (const run of groupLinkRuns(nodes)) {
    if (run.isBreak) {
      text += "\n";
      pendingUrlEnd = false;
      continue;
    }
    if (!run.href) {
      append(run.text);
      continue;
    }
    append(run.text.trim() === run.href ? run.text : `${run.text} ${run.href}`);
    pendingUrlEnd = true;
  }
  return text;
}

interface InlineRun {
  text: string;
  href: string | null;
  isBreak: boolean;
}

// 굵게 등으로 나뉜 같은 링크의 글자를 하나로 모음.
function groupLinkRuns(nodes: JSONContent[]) {
  const runs: InlineRun[] = [];
  for (const node of nodes) {
    if (node.type === "hardBreak") {
      runs.push({ text: "", href: null, isBreak: true });
      continue;
    }
    if (node.type !== "text" || !node.text) continue;
    const href = linkHref(node);
    const last = runs.at(-1);
    if (href && last && !last.isBreak && last.href === href) {
      last.text += node.text;
      continue;
    }
    runs.push({ text: node.text, href, isBreak: false });
  }
  return runs;
}

function linkHref(node: JSONContent) {
  const mark = node.marks?.find((item) => item.type === "link");
  const href: unknown = mark?.attrs?.href;
  return typeof href === "string" && href ? href : null;
}

function blockToLines(node: JSONContent, depth: number): string[] {
  switch (node.type) {
    case "paragraph":
      return inlineToText(node.content)
        .split("\n")
        .map((line) => INDENT.repeat(depth) + line);
    case "bulletList":
      return listToLines(node, depth, () => "• ");
    case "orderedList": {
      const start = Number(node.attrs?.start ?? 1);
      return listToLines(node, depth, (index) => `${start + index}. `);
    }
    case "taskList":
      return listToLines(node, depth, (_, item) =>
        item.attrs?.checked ? "☑ " : "☐ ",
      );
    default:
      return (node.content ?? []).flatMap((child) =>
        blockToLines(child, depth),
      );
  }
}

function listToLines(
  list: JSONContent,
  depth: number,
  marker: (index: number, item: JSONContent) => string,
) {
  return (list.content ?? []).flatMap((item, index) => {
    const [first, ...rest] = item.content ?? [];
    const firstLines =
      first?.type === "paragraph"
        ? inlineToText(first.content).split("\n")
        : [];
    const nested = (
      first?.type === "paragraph" ? rest : (item.content ?? [])
    ).flatMap((child) => blockToLines(child, depth + 1));
    const [head = "", ...tail] = firstLines;
    if (!head.trim() && !tail.some((line) => line.trim())) return nested;
    return [
      INDENT.repeat(depth) + marker(index, item) + head,
      ...tail.map((line) => INDENT.repeat(depth + 1) + line),
      ...nested,
    ];
  });
}

/**
 * 서식을 뺀 글자. 기존 글자 필드(description · notice)로 보내 v2 · 운영 · 인플루언서 앱이 계속 읽음.
 * 블록마다 줄을 바꾸고, 목록은 줄 앞에 기호를 붙이며, 빈 줄 · 빈 목록 항목은 넣지 않음.
 */
export function docToPlainText(doc: RichTextDoc | null | undefined) {
  if (!doc) return "";
  return blockToLines(doc, 0)
    .filter((line) => line.trim())
    .join("\n");
}

/** 서버와 같은 기준의 글자 수(줄바꿈 제외). */
export function plainTextLength(text: string) {
  return text.replace(/\r?\n/g, "").length;
}

/** 서식이 없던 글자(v2 캠페인 · 에디터 이전 v3 캠페인)를 줄마다 문단으로 바꿔 에디터에 엶. */
export function plainTextToDoc(
  text: string | null | undefined,
): RichTextDoc | null {
  if (!text) return null;
  return {
    type: "doc",
    content: text
      .split(/\r?\n/)
      .map((line) =>
        line
          ? { type: "paragraph", content: [{ type: "text", text: line }] }
          : { type: "paragraph" },
      ),
  };
}

type RichTextMark = NonNullable<JSONContent["marks"]>[number];

// 팔레트 밖 글자색은 지우고, 값이 모두 빈 글자 스타일은 뺌. 바뀐 것이 없으면 같은 배열을 돌려줌.
function normalizeMarks(marks: RichTextMark[]) {
  const next = marks.flatMap((mark) => {
    if (mark.type !== "textStyle") return [mark];
    const color = toPaletteColor(mark.attrs?.color);
    const attrs = { ...mark.attrs, color };
    if (Object.values(attrs).every((value) => value == null)) return [];
    return color === mark.attrs?.color ? [mark] : [{ ...mark, attrs }];
  });
  const changed =
    next.length !== marks.length ||
    next.some((mark, index) => mark !== marks[index]);
  return changed ? next : marks;
}

function normalizeColors(node: RichTextDoc): RichTextDoc {
  const marks = node.marks && normalizeMarks(node.marks);
  const content = node.content?.map(normalizeColors);
  const marksChanged = marks !== node.marks;
  const contentChanged =
    content?.some((child, index) => child !== node.content?.[index]) ?? false;
  if (!marksChanged && !contentChanged) return node;

  const next: RichTextDoc = { ...node };
  if (contentChanged) next.content = content;
  if (marksChanged) {
    if (marks?.length) next.marks = marks;
    else delete next.marks;
  }
  return next;
}

/**
 * 저장 · 비교 전에 거치는 정리. 글자가 없는 문서는 null(빈 에디터가 "입력 있음"으로 판정되지 않게)이고,
 * 글자색은 팔레트 색만 남김. 서버는 원본(JSON)을 그대로 저장하고 HTML만 팔레트로 정리하므로 여기서 맞춰 둘이 어긋나지 않게 함(API 요구 명세 A-5.6).
 */
export function normalizeRichTextDoc(doc: RichTextDoc | null | undefined) {
  return doc && docToPlainText(doc) ? normalizeColors(doc) : null;
}
