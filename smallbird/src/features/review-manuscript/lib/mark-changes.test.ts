import { markChanges } from "./mark-changes";

const RED = "color: rgb(255, 0, 0);";
const BLUE = "color: rgb(0, 0, 255);";

describe("markChanges", () => {
  it("문단 안에서 지운 단어는 빨간 취소선으로 되살리고 추가한 단어는 파랗게 칠한다", () => {
    const out = markChanges(
      "<p>안녕 친구들 반가워</p>",
      "<p>안녕 여러분 반가워</p>",
    );
    expect(out).toContain(`<span style="${RED}"><s>친구들</s></span>`);
    expect(out).toContain(`<span style="${BLUE}">여러분</span>`);
    expect(out).toContain("안녕 ");
  });

  it("바뀐 것이 없으면 그대로 둔다", () => {
    expect(markChanges("<p>그대로</p>", "<p>그대로</p>")).toBe("<p>그대로</p>");
  });

  it("새 문단은 통째로 파랗게, 통째로 지운 문단은 앞 문단 끝에 줄을 바꿔 빨간 취소선으로 넣는다", () => {
    const out = markChanges(
      "<p>첫 문단</p><p>지울 문단</p>",
      "<p>첫 문단</p><p>새 문단</p><p>추가 문단</p>",
    );
    expect(out).toContain(`<span style="${BLUE}">추가 문단</span>`);
    expect(out).toContain("지울");
    expect(out).toContain("<s>");
  });

  it("연속한 문단 여러 개를 지우면 원문 순서대로 넣는다", () => {
    const out = markChanges(
      "<p>첫 문단</p><p>둘째</p><p>셋째</p>",
      "<p>첫 문단</p>",
    );
    expect(out.indexOf("둘째")).toBeLessThan(out.indexOf("셋째"));
  });

  it("끝 단어를 지우고 뒤 문단도 지우면 지운 단어 뒤에 지운 문단이 온다", () => {
    const out = markChanges(
      "<p>안녕 친구들</p><p>지운 문단</p>",
      "<p>안녕 </p>",
    );
    expect(out.indexOf("친구들")).toBeLessThan(out.indexOf("지운 문단"));
  });

  it("기존 글자 서식(굵게·글꼴)은 유지하고 색만 더한다", () => {
    const out = markChanges(
      "<p>본문</p>",
      '<p>본문 <strong><span style="font-family: Georgia;">추가</span></strong></p>',
    );
    expect(out).toContain("<strong>");
    expect(out).toContain("font-family: Georgia");
    expect(out).toContain("color: rgb(0, 0, 255)");
  });
});
