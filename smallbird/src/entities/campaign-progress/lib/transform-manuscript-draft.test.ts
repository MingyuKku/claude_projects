import { transformManuscriptDraft } from "./transform-manuscript-draft";

describe("transformManuscriptDraft", () => {
  it("본문 이미지 주소를 같은 파일명의 파일 주소로 바꾸고 다른 속성은 그대로 둔다", () => {
    const draft = transformManuscriptDraft(
      {
        title: "제목",
        content:
          '<p>글</p><img src="https://x/error.svg" alt="a.png" title="a.png" width="200" data-display="inline"><img src="https://x/thumb.png" alt="none.png">',
      },
      [
        { url: "https://cdn/a.png", fileName: "a.png" },
        { url: null, fileName: "b.png" },
      ],
    );
    expect(draft.content).toBe(
      '<p>글</p><img src="https://cdn/a.png" alt="a.png" title="a.png" width="200" data-display="inline"><img src="https://x/thumb.png" alt="none.png">',
    );
  });

  it("이미지가 없으면 본문을 건드리지 않는다", () => {
    const content = '<p style="line-height: 340%;">글</p>';
    expect(transformManuscriptDraft({ title: "", content }, []).content).toBe(
      content,
    );
  });
});
