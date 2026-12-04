import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { plainTextToDoc } from "@/shared/lib/rich-text";

import { RichTextEditor } from "./RichTextEditor";

import type { RichTextEditorLabels } from "./RichTextEditor";

const labels: RichTextEditorLabels = {
  toolbar: "서식 도구",
  bold: "굵게",
  color: "글자색",
  colorReset: "기본값",
  colorOption: (color) => `글자색 ${color}`,
  link: "링크",
  linkPlaceholder: "URL 입력해 주세요.",
  linkSubmit: "확인",
  bulletList: "글머리 기호 목록",
  orderedList: "번호 목록",
  taskList: "체크리스트",
};

function renderEditor(value = plainTextToDoc("첫 줄\n둘째")) {
  const onChangeValue = vi.fn();
  const view = render(
    <RichTextEditor
      aria-label="캠페인 설명"
      value={value}
      onChangeValue={onChangeValue}
      maxLength={1000}
      labels={labels}
    />,
  );
  return { ...view, onChangeValue };
}

describe("RichTextEditor", () => {
  it("값을 보여 주고 글자 수는 줄바꿈을 빼고 센다", () => {
    renderEditor();

    expect(
      screen.getByRole("textbox", { name: "캠페인 설명" }),
    ).toHaveTextContent("첫 줄둘째");
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("1000")).toBeInTheDocument();
  });

  it("툴바 버튼을 이름으로 찾을 수 있다", () => {
    renderEditor();

    const toolbar = screen.getByRole("toolbar", { name: "서식 도구" });
    for (const name of [
      "굵게",
      "글자색",
      "링크",
      "글머리 기호 목록",
      "번호 목록",
      "체크리스트",
    ]) {
      expect(toolbar).toContainElement(screen.getByRole("button", { name }));
    }
  });

  it("밖에서 값이 바뀌면 다시 그리고, 그때는 변경을 알리지 않는다", () => {
    const { rerender, onChangeValue } = renderEditor();

    rerender(
      <RichTextEditor
        aria-label="캠페인 설명"
        value={plainTextToDoc("AI 결과")}
        onChangeValue={onChangeValue}
        maxLength={1000}
        labels={labels}
      />,
    );

    expect(
      screen.getByRole("textbox", { name: "캠페인 설명" }),
    ).toHaveTextContent("AI 결과");
    expect(onChangeValue).not.toHaveBeenCalled();
  });

  it("비활성이면 편집할 수 없고 툴바도 막는다", () => {
    render(
      <RichTextEditor
        aria-label="캠페인 설명"
        value={null}
        onChangeValue={vi.fn()}
        maxLength={1000}
        labels={labels}
        disabled
      />,
    );

    expect(
      screen.getByRole("textbox", { name: "캠페인 설명" }),
    ).toHaveAttribute("contenteditable", "false");
    expect(screen.getByRole("button", { name: "굵게" })).toBeDisabled();
  });

  it("aria-invalid가 바뀌면 편집 영역의 속성도 따라 바뀐다(입력으로 오류가 풀릴 때)", () => {
    const { rerender } = render(
      <RichTextEditor
        aria-label="캠페인 설명"
        aria-invalid
        value={plainTextToDoc("")}
        onChangeValue={() => {}}
        maxLength={1000}
        labels={labels}
      />,
    );

    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");

    rerender(
      <RichTextEditor
        aria-label="캠페인 설명"
        value={plainTextToDoc("입력")}
        onChangeValue={() => {}}
        maxLength={1000}
        labels={labels}
      />,
    );

    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });
});
