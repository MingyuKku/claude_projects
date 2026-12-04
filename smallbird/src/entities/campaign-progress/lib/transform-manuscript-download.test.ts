import { manuscriptBodyFromDownload } from "./transform-manuscript-download";

describe("manuscriptBodyFromDownload", () => {
  it("다운로드 HTML에서 제목 h1과 끝의 첨부파일 목록을 빼고 본문만 남긴다", () => {
    const html =
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>제목</title></head><body><h1>제목</h1><h2>후기</h2><p>본문<img src="https://cdn/a.png" alt="a.png"></p><h2>첨부파일</h2><ul><li><a href="https://cdn/a.png">a.png</a></li></ul></body></html>';

    expect(manuscriptBodyFromDownload(html)).toBe(
      '<h2>후기</h2><p>본문<img src="https://cdn/a.png" alt="a.png"></p>',
    );
  });

  it("첨부파일 목록이 없으면 본문 끝을 그대로 둔다", () => {
    expect(
      manuscriptBodyFromDownload(
        "<body><h1>제목</h1><ul><li>목록</li></ul></body>",
      ),
    ).toBe("<ul><li>목록</li></ul>");
  });
});
