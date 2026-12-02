import { describe, expect, it } from "vitest";

import { docToHtml } from "./html";

// 서버 HTML 허용 목록(API 요구 명세 A-5.6). 에디터가 만드는 HTML이 이 밖으로 나가면 서버 정리에서 지워져 원본과 어긋남.
const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "span",
  "a",
  "ul",
  "ol",
  "li",
  "label",
  "input",
  "div",
]);

const text = (value: string, marks?: object[]) => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const paragraph = (...content: object[]) => ({ type: "paragraph", content });

describe("docToHtml", () => {
  it("원본이 없으면 null이다", () => {
    expect(docToHtml(null)).toBeNull();
  });

  it("툴바의 모든 서식이 허용 목록 안의 태그로 나온다", () => {
    const html = docToHtml({
      type: "doc",
      content: [
        paragraph(
          text("굵게", [{ type: "bold" }]),
          text("색", [{ type: "textStyle", attrs: { color: "#F8484C" } }]),
          text("링크", [{ type: "link", attrs: { href: "https://a.com" } }]),
          { type: "hardBreak" },
        ),
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [paragraph(text("a"))] }],
        },
        {
          type: "orderedList",
          attrs: { start: 3 },
          content: [{ type: "listItem", content: [paragraph(text("b"))] }],
        },
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: true },
              content: [paragraph(text("c"))],
            },
          ],
        },
      ],
    });

    const container = document.createElement("div");
    container.innerHTML = html ?? "";
    const tags = new Set(
      [...container.querySelectorAll("*")].map((el) =>
        el.tagName.toLowerCase(),
      ),
    );

    expect([...tags].filter((tag) => !ALLOWED_TAGS.has(tag))).toEqual([]);
    expect(container.querySelector("ol")?.getAttribute("start")).toBe("3");
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "https://a.com",
    );
    expect(
      container
        .querySelector('li[data-type="taskItem"] input')
        ?.hasAttribute("checked"),
    ).toBe(true);
    expect(
      container.querySelector("span[style]")?.getAttribute("style"),
    ).toMatch(/^color: /);
  });
});
