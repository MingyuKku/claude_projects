import { describe, expect, it } from "vitest";

import {
  docToPlainText,
  normalizeRichTextDoc,
  plainTextLength,
  plainTextToDoc,
} from "./plain-text";

import type { RichTextDoc } from "./plain-text";

const text = (value: string, marks?: RichTextDoc["marks"]) => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const paragraph = (...content: RichTextDoc[]) => ({
  type: "paragraph",
  ...(content.length ? { content } : {}),
});
const item = (
  type: string,
  value: string,
  attrs?: Record<string, unknown>,
) => ({
  type,
  ...(attrs ? { attrs } : {}),
  content: [paragraph(text(value))],
});
const doc = (...content: RichTextDoc[]): RichTextDoc => ({
  type: "doc",
  content,
});
const link = (href: string) => [{ type: "link", attrs: { href } }];

describe("docToPlainText", () => {
  it("문단마다 줄을 바꾸고 빈 문단은 넣지 않는다", () => {
    expect(
      docToPlainText(
        doc(paragraph(text("첫 줄")), paragraph(), paragraph(text("둘째 줄"))),
      ),
    ).toBe("첫 줄\n둘째 줄");
  });

  it("목록은 줄 앞에 기호를 붙이고 번호는 시작 번호부터 센다", () => {
    expect(
      docToPlainText(
        doc(
          {
            type: "bulletList",
            content: [item("listItem", "가"), item("listItem", "나")],
          },
          {
            type: "orderedList",
            attrs: { start: 3 },
            content: [item("listItem", "셋"), item("listItem", "넷")],
          },
          {
            type: "taskList",
            content: [
              item("taskItem", "완료", { checked: true }),
              item("taskItem", "할 일", { checked: false }),
            ],
          },
        ),
      ),
    ).toBe("• 가\n• 나\n3. 셋\n4. 넷\n☑ 완료\n☐ 할 일");
  });

  it("빈 목록 항목은 넣지 않는다", () => {
    expect(
      docToPlainText(
        doc({
          type: "bulletList",
          content: [
            item("listItem", "가"),
            { type: "listItem", content: [paragraph()] },
          ],
        }),
      ),
    ).toBe("• 가");
  });

  it("중첩 목록은 들여 쓴다", () => {
    expect(
      docToPlainText(
        doc({
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                paragraph(text("상위")),
                { type: "bulletList", content: [item("listItem", "하위")] },
              ],
            },
          ],
        }),
      ),
    ).toBe("• 상위\n  • 하위");
  });

  it("링크 글자와 주소가 다르면 글자 뒤에 주소를 공백으로 띄워 붙인다", () => {
    expect(
      docToPlainText(
        doc(
          paragraph(
            text("공식몰", link("https://ex.com/a?x=1")),
            text("에서 구매"),
          ),
        ),
      ),
    ).toBe("공식몰 https://ex.com/a?x=1 에서 구매");
  });

  it("링크 글자가 주소와 같으면 주소만 넣고 뒤를 공백으로 끝낸다", () => {
    expect(
      docToPlainText(
        doc(
          paragraph(text("https://ex.com", link("https://ex.com")), text(")")),
        ),
      ),
    ).toBe("https://ex.com )");
  });

  it("서식으로 나뉜 같은 링크는 한 번만 주소를 붙인다", () => {
    expect(
      docToPlainText(
        doc(
          paragraph(
            text("공식", link("https://ex.com")),
            text("몰", [{ type: "bold" }, ...link("https://ex.com")]),
          ),
        ),
      ),
    ).toBe("공식몰 https://ex.com");
  });

  it("줄바꿈(hardBreak)은 줄을 바꾼다", () => {
    expect(
      docToPlainText(
        doc(paragraph(text("가"), { type: "hardBreak" }, text("나"))),
      ),
    ).toBe("가\n나");
  });

  it("값이 없으면 빈 글자다", () => {
    expect(docToPlainText(null)).toBe("");
  });
});

describe("plainTextLength", () => {
  it("줄바꿈은 세지 않는다", () => {
    expect(plainTextLength("가나\n다\r\n라")).toBe(4);
  });
});

describe("plainTextToDoc", () => {
  it("줄마다 문단으로 바꾸고 빈 줄은 빈 문단으로 둔다", () => {
    expect(plainTextToDoc("가\n\n나")).toEqual(
      doc(paragraph(text("가")), paragraph(), paragraph(text("나"))),
    );
  });

  it("글자가 없으면 null이다", () => {
    expect(plainTextToDoc("")).toBeNull();
    expect(plainTextToDoc(null)).toBeNull();
  });

  it("다시 글자로 바꾸면 빈 줄만 빠진다", () => {
    expect(docToPlainText(plainTextToDoc("가\n\n나"))).toBe("가\n나");
  });
});

describe("normalizeRichTextDoc", () => {
  it("글자가 없는 문서는 null이다", () => {
    expect(normalizeRichTextDoc(doc(paragraph()))).toBeNull();
    expect(
      normalizeRichTextDoc(
        doc({
          type: "bulletList",
          content: [{ type: "listItem", content: [paragraph()] }],
        }),
      ),
    ).toBeNull();
  });

  it("글자가 있으면 그대로 둔다", () => {
    const value = doc(paragraph(text("가")));
    expect(normalizeRichTextDoc(value)).toBe(value);
  });

  const color = (value: string | null) => [
    { type: "textStyle", attrs: { color: value } },
  ];

  it("팔레트 색은 대문자 hex로 맞추고 이미 맞으면 같은 객체를 돌려준다", () => {
    expect(
      normalizeRichTextDoc(doc(paragraph(text("가", color("#f8484c"))))),
    ).toEqual(doc(paragraph(text("가", color("#F8484C")))));

    const value = doc(paragraph(text("가", color("#F8484C"))));
    expect(normalizeRichTextDoc(value)).toBe(value);
  });

  it("팔레트 밖 색과 빈 글자 스타일은 지우고 다른 서식은 남긴다", () => {
    const bold = { type: "bold" };
    expect(
      normalizeRichTextDoc(
        doc(
          paragraph(
            text("가", [...color("#123456"), bold]),
            text("나", color(null)),
            text("다", color("red")),
          ),
        ),
      ),
    ).toEqual(doc(paragraph(text("가", [bold]), text("나"), text("다"))));
  });

  it("목록 안의 글자색도 정리한다", () => {
    expect(
      normalizeRichTextDoc(
        doc({
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [paragraph(text("가", color("rgb(0, 0, 0)")))],
            },
          ],
        }),
      ),
    ).toEqual(
      doc({
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [paragraph(text("가", color("#000000")))],
          },
        ],
      }),
    );
  });
});
