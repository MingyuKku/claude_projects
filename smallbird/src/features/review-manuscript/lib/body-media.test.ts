import { createElementTiptapExtensions, Editor } from "@/shared/lib/rich-text";

import {
  applySyncedBodyMedia,
  bindBodyMedia,
  collectBodyMedia,
} from "./body-media";

import type { ManuscriptMedia } from "@/entities/campaign-progress";

const media = (
  id: number,
  index: number,
  fileName: string,
  isVideo = false,
): ManuscriptMedia => ({
  id,
  index,
  url: `https://cdn/${fileName}`,
  fileName,
  isVideo,
  duration: null,
});

const img = (alt: string, title = alt) =>
  `<img src="https://old/${alt}" alt="${alt}" title="${title}">`;

function editorWith(html: string) {
  const editor = new Editor({
    extensions: createElementTiptapExtensions(),
    content: html,
  });
  onTestFinished(() => editor.destroy());
  return editor;
}

describe("본문 이미지와 서버 파일 목록", () => {
  it("파일명으로 먼저, 나머지는 순서대로 짝짓고 본문 순서대로 목록을 만든다", () => {
    const files = [
      media(1, 0, "a.png"),
      media(2, 1, "b.png"),
      media(3, 2, "c.png"),
    ];
    // b는 이름이 같고, x는 이름이 없어 남은 것(a) 중 첫 번째와 순서로 짝지음. c는 본문에서 지워짐.
    const editor = editorWith(`<p>${img("b.png")}${img("x.png")}</p>`);
    bindBodyMedia(editor, files);

    const { items, removed } = collectBodyMedia(
      editor.state.doc,
      files,
      new Map(),
    );
    expect(items.map((item) => item.key)).toEqual(["i2", "i1"]);
    expect(removed.map((item) => item.id)).toEqual([3]);
  });

  it("새로 넣은 파일은 올린 뒤 서버 주소·짝으로 바꾸고, 못 찾은 수를 돌려준다", () => {
    const pending = new Map([
      ["n1", new File(["n"], "new.png", { type: "image/png" })],
      ["n2", new File(["m"], "missing.png", { type: "image/png" })],
    ]);
    const editor = editorWith("<p>본문</p>");
    editor.commands.insertContent([
      {
        type: "image",
        attrs: { src: "blob:1", alt: "new.png", localKey: "n1" },
      },
      {
        type: "image",
        attrs: { src: "blob:2", alt: "missing.png", localKey: "n2" },
      },
    ]);

    const { items } = collectBodyMedia(editor.state.doc, [], pending);
    expect(items.map((item) => "file" in item)).toEqual([true, true]);

    const left = applySyncedBodyMedia(
      editor,
      [media(9, 0, "new.png")],
      pending,
    );
    expect(left).toBe(1);
    expect(editor.getHTML()).toContain('src="https://cdn/new.png"');
    expect(pending.has("n1")).toBe(false);
  });
});
