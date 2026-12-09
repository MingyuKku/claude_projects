import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FullTextHint } from "./FullTextHint";

const NAME = "F&B 신제품 브랜드 기획전";

/** jsdom은 레이아웃이 없어 그려진 높이를 흉내 냄(넘친 줄은 아래로 숨음). */
function stubHeights(scrollHeight: number, clientHeight: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    scrollHeight,
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
    clientHeight,
  );
}

afterEach(() => vi.restoreAllMocks());

describe("FullTextHint", () => {
  it("한 줄에 다 보이는 이름은 버튼 없이 글자로만 그리고 올려도 전체 이름을 띄우지 않는다", async () => {
    stubHeights(20, 20);
    const user = userEvent.setup();
    render(<FullTextHint text={NAME} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    await user.hover(screen.getByText(NAME));

    expect(screen.getAllByText(NAME)).toHaveLength(1);
  });

  it("잘린 이름은 올리면 전체 이름을 띄우고 벗어나면 닫는다", async () => {
    stubHeights(40, 20);
    const user = userEvent.setup();
    render(<FullTextHint text={NAME} />);
    const trigger = screen.getByRole("button", { name: NAME });

    await user.hover(trigger);
    expect(screen.getAllByText(NAME)).toHaveLength(2);

    await user.unhover(trigger);
    expect(screen.getAllByText(NAME)).toHaveLength(1);
  });

  it("button에 말줄임이 적용되지 않는 브라우저(WebKit)에서도 글자↔버튼 전환을 반복하지 않는다", () => {
    // WebKit은 button에 line-clamp를 적용하지 않아 button 자체를 재면 넘친 줄이 다 보임.
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(40);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.tagName === "BUTTON" ? 40 : 20;
      },
    );

    render(<FullTextHint text={NAME} />);

    expect(screen.getByRole("button", { name: NAME })).toBeInTheDocument();
  });

  it("잘린 이름은 눌러도(터치) 전체 이름을 띄운다", async () => {
    stubHeights(40, 20);
    const user = userEvent.setup();
    render(<FullTextHint text={NAME} />);

    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: NAME }),
    });

    expect(screen.getAllByText(NAME)).toHaveLength(2);
  });
});

describe("FullTextHint 한 줄 말줄임(ellipsis)", () => {
  it("가로로 넘쳐 말줄임된 글자도 잘린 것으로 보고 올리면 전체를 띄운다", async () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    const user = userEvent.setup();
    render(<FullTextHint text={NAME} overflow="ellipsis" />);

    await user.hover(screen.getByRole("button", { name: NAME }));

    expect(screen.getAllByText(NAME)).toHaveLength(2);
  });

  it("행간이 글자 크기와 같아 아래 획만 넘친 높이는 잘린 것으로 보지 않는다", () => {
    // 실측: ds-text-sm-none(14px·행간 14px)에서 scrollHeight 16, clientHeight 14, 폭은 같음.
    stubHeights(16, 14);
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(412);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(412);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 412, 14),
    );
    render(<FullTextHint text={NAME} overflow="ellipsis" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("정수 폭은 같아도 0.5px 미만으로 넘쳐 말줄임된 글자는 잘린 것으로 본다", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(412);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(412);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 412, 14),
    );
    Object.defineProperty(Range.prototype, "getBoundingClientRect", {
      configurable: true,
      value: () => new DOMRect(0, 0, 412.3, 14),
    });
    render(<FullTextHint text={NAME} overflow="ellipsis" />);
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");

    expect(screen.getByRole("button", { name: NAME })).toBeInTheDocument();
  });

  describe("정수로 맞춘 폭이 1px 다를 때(scrollWidth 413, clientWidth 412)", () => {
    /** jsdom은 Range 크기를 재지 못해 글자의 소수점 폭을 흉내 냄. */
    function stubWidths(textWidth: number, boxWidth: number) {
      vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(
        413,
      );
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
        412,
      );
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, boxWidth, 14),
      );
      Object.defineProperty(Range.prototype, "getBoundingClientRect", {
        configurable: true,
        value: () => new DOMRect(0, 0, textWidth, 14),
      });
    }

    afterEach(() => {
      Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
    });

    it("글자가 칸 안에 다 들어가면(소수점 반올림 차이) 잘린 것으로 보지 않는다", () => {
      stubWidths(412.09, 412.09);
      render(<FullTextHint text={NAME} overflow="ellipsis" />);

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("1px 안쪽으로만 넘쳐도 말줄임된 글자는 잘린 것으로 본다", () => {
      stubWidths(412.6, 412);
      render(<FullTextHint text={NAME} overflow="ellipsis" />);

      expect(screen.getByRole("button", { name: NAME })).toBeInTheDocument();
    });
  });
});

describe("FullTextHint 호버 전용(isHoverOnly)", () => {
  it("잘려도 버튼을 만들지 않고, 올리면 전체를 띄운다", async () => {
    stubHeights(40, 20);
    const user = userEvent.setup();
    render(<FullTextHint text={NAME} isHoverOnly />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    await user.hover(screen.getByText(NAME));

    expect(screen.getAllByText(NAME)).toHaveLength(2);
  });

  it("눌러도 전체를 띄우지 않고 누름을 감싼 줄에 넘긴다", async () => {
    stubHeights(40, 20);
    const user = userEvent.setup();
    const onClickRow = vi.fn();
    render(
      <button type="button" onClick={onClickRow}>
        <FullTextHint text={NAME} isHoverOnly />
      </button>,
    );

    await user.pointer({ keys: "[TouchA]", target: screen.getByText(NAME) });

    expect(onClickRow).toHaveBeenCalledOnce();
    expect(screen.getAllByText(NAME)).toHaveLength(1);
  });
});

describe("FullTextHint 내용(children)", () => {
  it("칸에는 children을 그리고 전체 보기에는 text를 띄운다", async () => {
    stubHeights(40, 20);
    const user = userEvent.setup();
    render(
      <FullTextHint text={NAME}>
        <mark>F&B</mark> 신제품 브랜드 기획전
      </FullTextHint>,
    );

    await user.hover(screen.getByRole("button"));

    expect(screen.getByText("F&B", { selector: "mark" })).toBeInTheDocument();
    expect(screen.getByText(NAME)).toBeInTheDocument();
  });
});
