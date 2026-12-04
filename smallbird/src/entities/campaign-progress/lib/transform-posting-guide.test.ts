import { createEmptyBasicCondition } from "../model/posting-guide";
import { toBasicConditionRequest } from "./transform-posting-guide";

describe("toBasicConditionRequest", () => {
  it("유의 사항 서식 원본과 표시용 HTML을 함께 보낸다", () => {
    const noticeDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "꼭 " },
            { type: "text", text: "지켜 주세요", marks: [{ type: "bold" }] },
          ],
        },
      ],
    };

    const request = toBasicConditionRequest({
      ...createEmptyBasicCondition(),
      notice: "꼭 지켜 주세요",
      noticeDoc,
    });

    expect(request.noticeDoc).toEqual(noticeDoc);
    expect(request.noticeHtml).toBe("<p>꼭 <strong>지켜 주세요</strong></p>");
  });
});
