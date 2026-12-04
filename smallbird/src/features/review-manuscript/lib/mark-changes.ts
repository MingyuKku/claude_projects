import { createElementTiptapExtensions, Editor } from "@/shared/lib/rich-text";
import { diffTextLists, diffWords } from "@/shared/lib/text-diff";

/** 지운 글자(빨간 취소선)·추가한 글자(파란 글씨) 색(REQ-14-0110, 사용자 2026-12-03 "red, blue"). */
export const CHANGE_COLORS = { removed: "#ff0000", added: "#0000ff" } as const;

type DocNode = Editor["state"]["doc"];
type Transaction = Editor["state"]["tr"];

interface Block {
  pos: number;
  node: DocNode;
  text: string;
}

type Change =
  | { kind: "color"; from: number; to: number }
  | {
      kind: "insert";
      at: number;
      text: string;
      withBreak: "before" | "after" | null;
    };

/** 문단·제목처럼 글자를 담는 블록을 문서 순서대로. */
function textblocks(doc: DocNode): Block[] {
  const blocks: Block[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    blocks.push({ pos, node, text: node.textContent });
    return false;
  });
  return blocks;
}

/** 블록 글자 순번 → 문서 위치. 이미지·줄바꿈처럼 글자 없는 칸은 건너뜀. 마지막 칸은 블록 끝. */
function charPositions(block: Block): number[] {
  const positions: number[] = [];
  let pos = block.pos + 1;
  block.node.forEach((child) => {
    const length = child.isText ? (child.text?.length ?? 0) : 0;
    for (let index = 0; index < length; index += 1) positions.push(pos + index);
    pos += child.nodeSize;
  });
  positions.push(pos);
  return positions;
}

/** 고친 블록 하나: 이전 글과 단어 단위로 비교해 추가는 파랑, 지운 글은 그 자리에 빨간 취소선으로 넣음. */
function compareBlock(block: Block, before: string, changes: Change[]) {
  const positions = charPositions(block);
  let offset = 0;
  for (const part of diffWords(before, block.text)) {
    const length = part.value.length;
    if (part.removed) {
      changes.push({
        kind: "insert",
        at: positions[offset] as number,
        text: part.value,
        withBreak: null,
      });
    } else if (part.added) {
      changes.push({
        kind: "color",
        from: positions[offset] as number,
        to: (positions[offset + length - 1] as number) + 1,
      });
      offset += length;
    } else offset += length;
  }
}

/** 새로 생긴 블록은 글자 전체를 파랑. */
function addedBlock(block: Block, changes: Change[]) {
  if (block.text === "") return;
  const positions = charPositions(block);
  changes.push({
    kind: "color",
    from: positions[0] as number,
    to: (positions[block.text.length - 1] as number) + 1,
  });
}

function applyChanges(tr: Transaction, changes: Change[]) {
  const { schema } = tr.doc.type;
  const textStyle = schema.marks.textStyle;
  const strike = schema.marks.strike;
  const hardBreak = schema.nodes.hardBreak;
  if (!textStyle || !strike || !hardBreak) return;
  // 뒤에서부터 바꿔야 앞쪽 위치가 밀리지 않음. 같은 위치면 색칠을 먼저(넣은 글이 색칠 범위에 끼지 않게),
  // 같은 위치에 넣는 글끼리는 나중에 생긴 것부터 넣어야 원문 순서대로 놓임(같은 자리에 넣으면 앞에 붙음).
  const ordered = changes
    .map((change, seq) => ({ change, seq }))
    .sort((a, b) => {
      const posA = a.change.kind === "color" ? a.change.from : a.change.at;
      const posB = b.change.kind === "color" ? b.change.from : b.change.at;
      if (posA !== posB) return posB - posA;
      if (a.change.kind !== b.change.kind)
        return a.change.kind === "color" ? -1 : 1;
      return b.seq - a.seq;
    });
  for (const { change } of ordered) {
    if (change.kind === "color") {
      tr.doc.nodesBetween(change.from, change.to, (node, pos) => {
        if (!node.isText) return;
        const previous = node.marks.find((mark) => mark.type === textStyle);
        tr.addMark(
          Math.max(change.from, pos),
          Math.min(change.to, pos + node.nodeSize),
          textStyle.create({ ...previous?.attrs, color: CHANGE_COLORS.added }),
        );
      });
      continue;
    }
    const text = schema.text(change.text, [
      strike.create(),
      textStyle.create({ color: CHANGE_COLORS.removed }),
    ]);
    const nodes =
      change.withBreak === "before"
        ? [hardBreak.create(), text]
        : change.withBreak === "after"
          ? [text, hardBreak.create()]
          : [text];
    tr.insert(change.at, nodes);
  }
}

/**
 * 크리에이터가 마지막으로 제출한 원고(before)와 광고주가 고친 원고(after)를 비교해, 지운 글자는 빨간 취소선,
 * 추가한 글자는 파란 글씨로 칠한 HTML을 만듦(REQ-14-0110). 저장 형식은 평범한 취소선·글자색 서식이라
 * 인플루언서 앱도 그대로 보여 줌. 블록(문단·제목·목록 항목) 단위로 짝을 맞춘 뒤 블록 안은 단어 단위로 비교.
 * 통째로 지운 블록은 앞 블록 끝(없으면 첫 블록 앞)에 줄바꿈과 함께 넣음. 이미지·서식만 바뀐 것은 표시하지 않음.
 */
export function markChanges(beforeHtml: string, afterHtml: string) {
  const extensions = createElementTiptapExtensions();
  const before = new Editor({ extensions, content: beforeHtml });
  const after = new Editor({ extensions, content: afterHtml });
  try {
    const beforeBlocks = textblocks(before.state.doc).map(
      (block) => block.text,
    );
    const blocks = textblocks(after.state.doc);
    const changes: Change[] = [];
    const removedBlock = (text: string, index: number) => {
      if (text === "") return;
      const previous = blocks[index - 1];
      const next = blocks[index];
      if (previous) {
        const positions = charPositions(previous);
        changes.push({
          kind: "insert",
          at: positions[positions.length - 1] as number,
          text,
          withBreak: "before",
        });
      } else if (next) {
        changes.push({
          kind: "insert",
          at: next.pos + 1,
          text,
          withBreak: "after",
        });
      }
    };
    const parts = diffTextLists(
      beforeBlocks,
      blocks.map((block) => block.text),
    );
    let index = 0;
    for (let partIndex = 0; partIndex < parts.length; partIndex += 1) {
      const part = parts[partIndex];
      if (!part) continue;
      if (!part.added && !part.removed) {
        index += part.value.length;
        continue;
      }
      if (part.added) {
        part.value.forEach((_, offset) =>
          addedBlock(blocks[index + offset] as Block, changes),
        );
        index += part.value.length;
        continue;
      }
      // 지운 블록 바로 뒤에 추가된 블록이 있으면 하나씩 짝지어 "고친 블록"으로 봄.
      const next = parts[partIndex + 1];
      const added = next?.added ? next.value.length : 0;
      part.value.forEach((text, offset) => {
        if (offset < added)
          compareBlock(blocks[index + offset] as Block, text, changes);
        else removedBlock(text, index + added);
      });
      for (let offset = part.value.length; offset < added; offset += 1)
        addedBlock(blocks[index + offset] as Block, changes);
      index += added;
      if (next?.added) partIndex += 1;
    }
    const tr = after.state.tr;
    applyChanges(tr, changes);
    after.view.dispatch(tr);
    return after.getHTML();
  } finally {
    before.destroy();
    after.destroy();
  }
}
