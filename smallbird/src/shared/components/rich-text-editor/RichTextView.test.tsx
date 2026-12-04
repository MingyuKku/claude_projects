import { render, screen } from "@testing-library/react";

import { RichTextView } from "./RichTextView";

describe("RichTextView", () => {
  it("서식 원본을 읽기 전용으로 그린다", async () => {
    render(
      <RichTextView
        label="유의 사항"
        doc={{
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "꼭 ", marks: [] },
                {
                  type: "text",
                  text: "지켜 주세요",
                  marks: [{ type: "bold" }],
                },
              ],
            },
          ],
        }}
      />,
    );

    const view = await screen.findByRole("document", { name: "유의 사항" });
    expect(view).toHaveAttribute("contenteditable", "false");
    expect(view.querySelector("strong")).toHaveTextContent("지켜 주세요");
  });
});
