import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { MailorderNumberField } from "./MailorderNumberField";

import type { MailorderParts } from "../lib/mailorder";

function Holder() {
  const [parts, setParts] = useState<MailorderParts>(["", "", ""]);
  return <MailorderNumberField parts={parts} onChangeParts={setParts} />;
}

describe("MailorderNumberField 지역 칸", () => {
  it("영어·숫자는 입력되지 않고 비어 있다", async () => {
    const user = userEvent.setup();
    render(<Holder />);
    const region = screen.getByLabelText("통신판매 신고번호 지역");
    await user.type(region, "abc123!");
    expect(region).toHaveValue("");
  });

  it("한글은 입력되고 영어·숫자는 섞여도 한글만 남는다", async () => {
    const user = userEvent.setup();
    render(<Holder />);
    const region = screen.getByLabelText("통신판매 신고번호 지역");
    await user.type(region, "서a울1");
    expect(region).toHaveValue("서울");
  });

  it("조합 중인 낱자는 입력 중에 남고, 포커스를 벗어나면 지워진다", async () => {
    const user = userEvent.setup();
    render(<Holder />);
    const region = screen.getByLabelText("통신판매 신고번호 지역");
    fireEvent.change(region, { target: { value: "서ㅇ" } });
    expect(region).toHaveValue("서ㅇ");
    await user.click(region);
    await user.tab();
    expect(region).toHaveValue("서");
  });
});
