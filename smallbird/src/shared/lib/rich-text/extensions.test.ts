import { Editor } from "@tiptap/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  bypassPlainTextLimit,
  createRichTextExtensions,
  normalizeLinkHref,
} from "./extensions";
import { docToPlainText, plainTextLength } from "./plain-text";

describe("normalizeLinkHref", () => {
  it("스킴이 없으면 https를 붙인다", () => {
    expect(normalizeLinkHref("brand.com/a?x=1")).toBe(
      "https://brand.com/a?x=1",
    );
  });

  it("http · https 주소는 그대로 두고 앞뒤 공백을 뗀다", () => {
    expect(normalizeLinkHref(" http://brand.com ")).toBe("http://brand.com");
    expect(normalizeLinkHref("HTTPS://brand.com")).toBe("HTTPS://brand.com");
  });

  it("http · https가 아닌 스킴은 거부한다", () => {
    expect(normalizeLinkHref("javascript:alert(1)")).toBeNull();
    expect(normalizeLinkHref("mailto:a@brand.com")).toBeNull();
    expect(normalizeLinkHref("ftp://brand.com")).toBeNull();
    expect(normalizeLinkHref("data:text/html,<b>x</b>")).toBeNull();
  });

  it("빈 값은 null이다", () => {
    expect(normalizeLinkHref("")).toBeNull();
    expect(normalizeLinkHref("   ")).toBeNull();
  });
});

describe("글자 수 제한", () => {
  const editors: Editor[] = [];

  function createEditor(content: string, maxLength = 5) {
    const editor = new Editor({
      extensions: createRichTextExtensions({ maxLength }),
      content,
    });
    editors.push(editor);
    return editor;
  }

  const length = (editor: Editor) =>
    plainTextLength(docToPlainText(editor.getJSON()));

  afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy());
  });

  it("한도 안의 입력은 받는다", () => {
    const editor = createEditor("<p>ab</p>");
    editor.commands.insertContent("cde");
    expect(length(editor)).toBe(5);
  });

  it("한도를 넘는 입력은 받지 않는다", () => {
    const editor = createEditor("<p>abcde</p>");
    editor.commands.insertContent("f");
    expect(length(editor)).toBe(5);
    expect(editor.getText()).toBe("abcde");
  });

  it("붙여 넣은 글이 넘치면 넘친 만큼 잘라 낸다", () => {
    const editor = createEditor("<p>ab</p>");
    editor.commands.focus("end");
    editor.view.dispatch(
      editor.state.tr.insertText("cdefgh").setMeta("paste", true),
    );
    expect(length(editor)).toBe(5);
    expect(editor.getText()).toBe("abcde");
  });

  it("목록 기호도 글자 수에 센다", () => {
    const editor = createEditor("<ul><li><p>abc</p></li></ul>");
    // 문서 글자는 3자지만 저장되는 글자는 `• abc` 5자라 더 넣을 수 없음.
    expect(length(editor)).toBe(5);
    editor.commands.focus("end");
    editor.commands.insertContent("d");
    expect(length(editor)).toBe(5);
  });

  it("이미 한도를 넘은 옛 데이터는 줄이는 편집만 받는다", () => {
    const editor = createEditor("<p>abcdefgh</p>");
    expect(length(editor)).toBe(8);

    editor.commands.focus("end");
    editor.commands.insertContent("i");
    expect(length(editor)).toBe(8);

    editor.commands.deleteRange({ from: 7, to: 9 });
    expect(length(editor)).toBeLessThan(8);
  });

  it("밖에서 값을 넣을 때는 제한을 건너뛴다", () => {
    const editor = createEditor("<p>ab</p>");
    editor
      .chain()
      .command(({ tr }) => {
        bypassPlainTextLimit(tr);
        return true;
      })
      .setContent("<p>abcdefgh</p>", { emitUpdate: false })
      .run();
    expect(length(editor)).toBe(8);
  });
});
