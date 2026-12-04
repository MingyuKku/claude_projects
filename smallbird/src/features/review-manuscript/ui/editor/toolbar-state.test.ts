import { createElementTiptapExtensions, Editor } from "@/shared/lib/rich-text";

import {
  applyLink,
  changeIndent,
  isUnlistedFormatShortcut,
  selectState,
  setAlignment,
} from "./toolbar-state";

function editorWith(html: string) {
  const editor = new Editor({
    extensions: createElementTiptapExtensions(),
    content: html,
  });
  onTestFinished(() => editor.destroy());
  return editor;
}

describe("원고 툴바 블록 속성(element-tiptap 규칙)", () => {
  it("인용 안에서 들여쓰기는 인용에만 한 칸 붙인다", () => {
    const editor = editorWith("<blockquote><p>인용</p></blockquote>");
    editor.commands.setTextSelection(3);
    changeIndent(editor, 1);
    expect(editor.getHTML()).toBe(
      '<blockquote data-indent="1"><p>인용</p></blockquote>',
    );
  });

  it("목록 안에서는 들여쓰기하지 않는다", () => {
    const editor = editorWith("<ul><li><p>항목</p></li></ul>");
    editor.commands.setTextSelection(4);
    changeIndent(editor, 1);
    expect(editor.getHTML()).not.toContain("data-indent");
  });

  it("목록 항목 정렬은 항목(li)에만 붙이고 안 문단에는 붙이지 않는다", () => {
    const editor = editorWith("<ul><li><p>항목</p></li></ul>");
    editor.commands.setTextSelection(4);
    setAlignment(editor, "center");
    expect(editor.getHTML()).toBe(
      '<ul><li style="text-align: center;"><p>항목</p></li></ul>',
    );
  });

  it("고른 글자 없이 링크를 넣으면 주소 글자를 링크로 넣는다", () => {
    const editor = editorWith("<p>본문</p>");
    editor.commands.setTextSelection(3);
    expect(applyLink(editor, "example.com")).toBe(true);
    expect(editor.getHTML()).toContain('href="https://example.com"');
    expect(editor.getHTML()).toContain(">https://example.com</a>");
  });
});

describe("isUnlistedFormatShortcut", () => {
  const key = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);

  it("명세에 없는 서식 단축키는 막는다", () => {
    expect(
      isUnlistedFormatShortcut(
        key({ code: "KeyS", metaKey: true, shiftKey: true }),
      ),
    ).toBe(true);
    expect(
      isUnlistedFormatShortcut(
        key({ code: "KeyB", ctrlKey: true, shiftKey: true }),
      ),
    ).toBe(true);
    expect(
      isUnlistedFormatShortcut(
        key({ code: "Digit9", metaKey: true, shiftKey: true }),
      ),
    ).toBe(true);
    expect(
      isUnlistedFormatShortcut(
        key({ code: "Digit5", metaKey: true, altKey: true }),
      ),
    ).toBe(true);
  });

  it("명세에 있는 서식 단축키와 일반 입력은 그대로 둔다", () => {
    expect(isUnlistedFormatShortcut(key({ code: "KeyB", metaKey: true }))).toBe(
      false,
    );
    expect(
      isUnlistedFormatShortcut(
        key({ code: "Digit2", metaKey: true, altKey: true }),
      ),
    ).toBe(false);
    expect(
      isUnlistedFormatShortcut(key({ code: "KeyS", shiftKey: true })),
    ).toBe(false);
  });
});

describe("selectState 문단 스타일", () => {
  it("원고에 있는 제목 5도 그 단계로 돌려준다", () => {
    const editor = editorWith("<h5>\uc81c\ubaa9</h5>");
    editor.commands.setTextSelection(2);
    expect(selectState({ editor }).heading).toBe("5");
  });
});
