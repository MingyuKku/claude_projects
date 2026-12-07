import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { IdFind } from "./IdFind";

function renderIdFind() {
  render(<IdFind onClickGoLogin={vi.fn()} onClickGoFindPassword={vi.fn()} />);
}

describe("IdFind 입력", () => {
  it("이름·휴대폰·이메일은 서버가 판정하므로 입력을 막지 않는다", async () => {
    const user = userEvent.setup();
    renderIdFind();

    await user.type(
      screen.getByRole("textbox", { name: "이름" }),
      "홍길동12!@# Kim-Lee_9",
    );
    expect(screen.getByRole("textbox", { name: "이름" })).toHaveValue(
      "홍길동12!@# Kim-Lee_9",
    );

    await user.click(screen.getByRole("button", { name: "카카오톡" }));
    const phone = screen.getByRole("textbox", { name: "휴대폰 번호" });
    await user.type(phone, "010-1234-5678");
    expect(phone).toHaveValue("010-1234-5678");
    expect(phone).not.toHaveAttribute("maxLength");
  });

  it("이메일 입력칸에 길이 제한을 두지 않는다", async () => {
    const user = userEvent.setup();
    renderIdFind();
    await user.type(screen.getByRole("textbox", { name: "이름" }), "홍길동");

    await user.click(screen.getByRole("button", { name: "이메일" }));

    expect(screen.getByRole("textbox", { name: "이메일" })).not.toHaveAttribute(
      "maxLength",
    );
  });
});
