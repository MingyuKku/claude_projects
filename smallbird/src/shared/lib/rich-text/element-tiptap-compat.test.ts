import { Editor } from "@tiptap/react";

import { createElementTiptapExtensions } from "./element-tiptap-compat";

function roundTrip(html: string) {
  const editor = new Editor({
    extensions: createElementTiptapExtensions(),
    content: html,
  });
  const out = editor.getHTML();
  editor.destroy();
  return out;
}

const IMG =
  '<img src="https://cdn/a.png" alt="a.png" title="a.png" width="200" data-display="inline">';

describe("element-tiptap 원고 HTML 호환", () => {
  it("링크는 http · https 주소만 남기고, 나머지 주소는 글자만 남긴다", () => {
    const out = roundTrip(
      '<p><a href="https://a.com">에이</a><a href="http://b.com">비</a><a href="mailto:x@y.com">메일</a><a href="tel:0101234">전화</a><a href="ftp://c.com">에프</a></p>',
    );
    expect(out).toContain('href="https://a.com"');
    expect(out).toContain('href="http://b.com"');
    expect(out).not.toMatch(/mailto:|tel:|ftp:/);
    expect(out).toContain("메일");
  });

  it("문단 정렬·줄 간격·들여쓰기를 같은 모양으로 되돌려 쓴다", () => {
    const out = roundTrip(
      '<p style="text-align: center;line-height: 340%;" data-indent="2">가운데</p><p style="text-align: left;">왼쪽</p>',
    );
    expect(out).toContain('data-indent="2"');
    expect(out).toContain("text-align: center;");
    expect(out).toContain("line-height: 340%;");
    // 왼쪽 정렬은 element-tiptap처럼 쓰지 않음.
    expect(out).toContain("<p>왼쪽</p>");
  });

  it("글자 서식을 element-tiptap이 읽는 태그·스타일로 쓴다", () => {
    const out = roundTrip(
      '<p><strong>굵게</strong><em>기울임</em><u>밑줄</u><s>취소</s><span style="color: rgb(255, 0, 0);">빨강</span><span style="background-color: rgb(255, 255, 0);">형광</span><span style="font-family: Georgia">글꼴</span><a href="https://example.com">링크</a></p>',
    );
    for (const part of [
      "<strong>굵게</strong>",
      "<em>기울임</em>",
      "<u>밑줄</u>",
      "<s>취소</s>",
      "color: rgb(255, 0, 0)",
      "background-color: rgb(255, 255, 0)",
      "font-family: Georgia",
      'href="https://example.com"',
    ])
      expect(out).toContain(part);
  });

  it("제목·인용·목록·구분선·체크리스트를 보존한다", () => {
    const out = roundTrip(
      '<h2>제목</h2><blockquote><p>인용</p></blockquote><ul><li><p>글머리</p></li></ul><ol><li><p>번호</p></li></ol><hr><ul data-type="todo_list"><li data-type="todo_item" data-done="true"><span class="todo-checkbox" contenteditable="false"></span><div class="todo-content"><p>할 일</p></div></li></ul>',
    );
    for (const part of [
      "<h2>제목</h2>",
      "<blockquote><p>인용</p></blockquote>",
      "<ul><li><p>글머리</p></li></ul>",
      "<ol><li><p>번호</p></li></ol>",
      "<hr>",
      '<ul data-type="todo_list"><li data-done="true" data-type="todo_item">',
      '<div class="todo-content"><p>할 일</p></div>',
    ])
      expect(out).toContain(part);
  });

  it("이미지 속성을 그대로 보존한다", () => {
    expect(roundTrip(`<p>앞${IMG}뒤</p>`)).toContain(IMG);
  });

  it("화면 전용 짝 표시(localKey)는 HTML에 쓰지 않는다", () => {
    const editor = new Editor({
      extensions: createElementTiptapExtensions(),
      content: `<p>${IMG}</p>`,
    });
    editor.commands.command(({ tr }) => {
      tr.setNodeMarkup(1, undefined, {
        ...tr.doc.nodeAt(1)?.attrs,
        localKey: "i1",
      });
      return true;
    });
    expect(editor.state.doc.nodeAt(1)?.attrs.localKey).toBe("i1");
    expect(editor.getHTML()).toContain(IMG);
    editor.destroy();
  });

  it("글자 크기를 element-tiptap과 같은 font-size 스타일로 되돌려 쓴다", () => {
    const out = roundTrip(
      '<p><span style="font-size: 24px;">큰 글자</span></p>',
    );
    expect(out).toContain("font-size: 24px");
    expect(out).toContain("큰 글자");
  });
});
