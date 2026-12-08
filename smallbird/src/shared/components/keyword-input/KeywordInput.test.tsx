import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { KeywordInput } from "./KeywordInput";

function Harness() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <KeywordInput
      label="필수 해시태그"
      value={value}
      onChangeValue={setValue}
      placeholder="키워드 입력 후 Enter 키로 추가"
      removeLabel={(keyword) => `${keyword} 삭제`}
    />
  );
}

describe("KeywordInput", () => {
  it("Enter를 누르면 입력한 키워드가 칩으로 추가되고 입력창이 비워진다", async () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText("키워드 입력 후 Enter 키로 추가");

    await userEvent.type(input, "수분크림{Enter}");

    expect(screen.getByText("수분크림")).toBeInTheDocument();
    expect(input).toHaveValue("");
  });

  it("엔터 키 힌트를 지정해 Android 키보드의 동작 키가 '다음'으로 바뀌지 않게 한다", () => {
    render(<Harness />);

    // jsdom은 키보드(IME)의 동작 키를 흉내 내지 못해 속성으로 확인함. 지정하지 않으면 Android Chrome의 동작 키가
    // "다음"이 되고, 누르면 Enter 이벤트 없이 포커스만 다음 입력창으로 넘어가 키워드가 추가되지 않음.
    expect(
      screen.getByPlaceholderText("키워드 입력 후 Enter 키로 추가"),
    ).toHaveAttribute("enterkeyhint", "enter");
  });
});
