import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { PwFind } from "./PwFind";

function renderPwFind() {
  render(
    <MemoryRouter>
      <PwFind />
    </MemoryRouter>,
  );
}

describe("PwFind 입력 제한", () => {
  it("아이디의 공백은 입력되지 않는다", async () => {
    const user = userEvent.setup();
    renderPwFind();

    await user.type(
      screen.getByRole("textbox", { name: "가입 시 사용한 아이디" }),
      " ab c\td ",
    );

    expect(
      screen.getByRole("textbox", { name: "가입 시 사용한 아이디" }),
    ).toHaveValue("abcd");
  });

  it("지금의 가입 규칙에 맞지 않는 아이디도 그대로 입력된다", async () => {
    const user = userEvent.setup();
    renderPwFind();

    // 6자 미만·한 종류 문자·금지어는 규칙이 바뀌기 전 가입자일 수 있어 서버가 판정함.
    await user.type(
      screen.getByRole("textbox", { name: "가입 시 사용한 아이디" }),
      "admin",
    );

    expect(
      screen.getByRole("textbox", { name: "가입 시 사용한 아이디" }),
    ).toHaveValue("admin");
  });

  it("이름은 서버가 판정하므로 입력을 막지 않는다", async () => {
    const user = userEvent.setup();
    renderPwFind();

    await user.type(
      screen.getByRole("textbox", { name: "이름" }),
      "김민수7!!Park Jr.가나다라마바사아자차",
    );

    expect(screen.getByRole("textbox", { name: "이름" })).toHaveValue(
      "김민수7!!Park Jr.가나다라마바사아자차",
    );
  });
});
