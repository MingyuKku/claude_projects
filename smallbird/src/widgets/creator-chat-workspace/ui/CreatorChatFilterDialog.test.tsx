import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CreatorChatFilterChips } from "./CreatorChatFilterChips";
import { CreatorChatFilterDialog } from "./CreatorChatFilterDialog";

const CAMPAIGNS = [
  { campaignIdx: 7851, name: "덴탈츄" },
  { campaignIdx: 7852, name: "사료" },
];

// jsdom에는 matchMedia·scrollIntoView가 없어 TAB 이상 폭(팝오버)으로 흉내 냄.
beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: true,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

describe("CreatorChatFilterDialog", () => {
  it("조건을 바꾸기 전에는 적용할 수 없고, 진행 유형과 캠페인을 골라 적용한다", async () => {
    const onApply = vi.fn();
    const user = userEvent.setup();
    render(
      <CreatorChatFilterDialog
        value={{}}
        campaigns={CAMPAIGNS}
        onApply={onApply}
      />,
    );

    await user.click(screen.getByRole("button", { name: "필터" }));
    expect(screen.getByRole("button", { name: "적용하기" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "전체" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "매칭 완료" }));
    expect(screen.getByRole("button", { name: "매칭 완료" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "사료" }));
    await user.click(screen.getByRole("button", { name: "적용하기" }));

    expect(onApply).toHaveBeenCalledWith({
      stage: "IN_PROGRESS",
      campaignIdx: 7852,
    });
    expect(screen.queryByRole("button", { name: "적용하기" })).toBeNull();
  });

  it("진행 유형은 시안의 다섯 항목이고 숨김 처리된 항목은 만들지 않는다", async () => {
    const user = userEvent.setup();
    render(
      <CreatorChatFilterDialog
        value={{}}
        campaigns={CAMPAIGNS}
        onApply={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "필터" }));

    expect(
      screen
        .getAllByRole("button", { pressed: false })
        .concat(screen.getAllByRole("button", { pressed: true }))
        .map((button) => button.textContent),
    ).toEqual(
      expect.arrayContaining([
        "전체",
        "제안·협상",
        "매칭 완료",
        "원고 컨펌",
        "캠페인 완료",
      ]),
    );
    expect(screen.queryByRole("button", { name: "상품 Q&A" })).toBeNull();
  });

  it("캠페인에서 전체를 고르면 캠페인 조건이 풀리고 진행 유형은 그대로 둔다", async () => {
    const onApply = vi.fn();
    const user = userEvent.setup();
    render(
      <CreatorChatFilterDialog
        value={{ stage: "ENDED", campaignIdx: 7851 }}
        campaigns={CAMPAIGNS}
        onApply={onApply}
      />,
    );

    await user.click(screen.getByRole("button", { name: "필터" }));
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "전체" }));
    await user.click(screen.getByRole("button", { name: "적용하기" }));

    expect(onApply).toHaveBeenCalledWith({
      stage: "ENDED",
      campaignIdx: undefined,
    });
  });

  it("고른 캠페인이 선택지에서 빠져도 번호로 대신해 보인다", async () => {
    const user = userEvent.setup();
    render(
      <CreatorChatFilterDialog
        value={{ campaignIdx: 9 }}
        campaigns={CAMPAIGNS}
        onApply={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "필터" }));

    expect(screen.getByRole("combobox")).toHaveTextContent("캠페인 9");
  });
});

describe("CreatorChatFilterChips", () => {
  it("적용한 진행 유형과 캠페인을 칩으로 보이고 ×로 하나씩 푼다", async () => {
    const onRemoveStage = vi.fn();
    const onRemoveCampaign = vi.fn();
    const user = userEvent.setup();
    render(
      <CreatorChatFilterChips
        filters={{ stage: "IN_PROGRESS", campaignIdx: 7852 }}
        campaigns={CAMPAIGNS}
        onRemoveStage={onRemoveStage}
        onRemoveCampaign={onRemoveCampaign}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "캠페인 진행 중 조건 해제" }),
    );
    expect(onRemoveStage).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "사료 조건 해제" }));
    expect(onRemoveCampaign).toHaveBeenCalledTimes(1);
  });

  it("조건이 없으면 칩을 그리지 않는다", () => {
    render(
      <CreatorChatFilterChips
        filters={{}}
        campaigns={CAMPAIGNS}
        onRemoveStage={vi.fn()}
        onRemoveCampaign={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button")).toBeNull();
  });
});
