import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";

import { JoinStoreContext } from "../model/join-store-context";
import { createJoinStore } from "../model/store";
import { JoinCompanyStep } from "./JoinCompanyStep";

function renderCompanyStep(phoneNumber: string) {
  const store = createJoinStore();
  store
    .getState()
    .applyCertSuccess({ certIdx: 1, name: "테스트", phoneNumber });
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <JoinStoreContext value={store}>
        <JoinCompanyStep />
      </JoinStoreContext>
    </SWRConfig>,
  );
}

describe("JoinCompanyStep 담당자 연락처", () => {
  it("본인인증 번호가 있으면 채우고 고정한다", () => {
    renderCompanyStep("010-1111-2222");
    const contact = screen.getByLabelText("담당자 연락처");
    expect(contact).toHaveValue("01011112222");
    expect(contact).toBeDisabled();
  });

  it("서버가 번호를 주지 않았으면 직접 입력할 수 있다", () => {
    renderCompanyStep("");
    expect(screen.getByLabelText("담당자 연락처")).toBeEnabled();
  });

  it("직접 입력하면 숫자만 받고 15자에서 멈춘다", async () => {
    renderCompanyStep("");
    const contact = screen.getByLabelText("담당자 연락처");
    await userEvent.type(contact, "010-1234-5678-9012345");
    expect(contact).toHaveValue("010123456789012");
  });
});
