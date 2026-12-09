import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DateRangePicker } from "./DateRangePicker";

import type { DateRange } from "react-day-picker";

// 사용처처럼 고른 값을 상태로 들고 다시 넘김.
function ControlledPicker({
  onValueChange,
}: {
  onValueChange: (range: DateRange | undefined) => void;
}) {
  const [value, setValue] = useState<DateRange | undefined>();
  return (
    <DateRangePicker
      placeholder="날짜를 선택하세요."
      value={value}
      onValueChange={(range) => {
        setValue(range);
        onValueChange(range);
      }}
    />
  );
}

// jsdom에는 matchMedia가 없어 화면 폭을 흉내 냄. 기본은 TAB 이상(팝오버), MO 시트 테스트만 좁은 폭으로 바꿈.
function stubWidth(isTabletUp: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: query === "(min-width: 768px)" ? isTabletUp : false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  );
}

beforeEach(() => stubWidth(true));
afterEach(() => vi.unstubAllGlobals());

// 누르면 달력이 다시 그려져 날짜 버튼은 누를 때마다 새로 찾음.
function dayButton(index: number) {
  const grid = screen.getAllByRole("grid")[0];
  const button = grid && within(grid).getAllByRole("button")[index];
  if (!button) throw new Error("날짜 버튼이 없음");
  return button;
}

describe("DateRangePicker", () => {
  it("값이 없으면 안내 문구를, 있으면 시작일 ~ 종료일을 보여 준다", () => {
    const { rerender } = render(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        onValueChange={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: "날짜를 선택하세요." }),
    ).toBeInTheDocument();
    rerender(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        value={{ from: new Date(2026, 10, 1), to: new Date(2026, 10, 7) }}
        onValueChange={() => {}}
      />,
    );
    expect(screen.getByRole("button")).toHaveTextContent("~");
  });

  it("시작일과 종료일을 차례로 고르면 범위를 돌려주고 달력을 닫는다", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        value={{ from: new Date(2026, 10, 1), to: undefined }}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button"));
    await user.click(screen.getByRole("button", { name: /11월 7일/ }));
    const range = onValueChange.mock.lastCall?.[0];
    expect(range.from).toEqual(new Date(2026, 10, 1));
    expect(range.to).toEqual(new Date(2026, 10, 7));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("빈 범위에서 시작일·종료일을 이어 누르면 종료일을 고를 때 범위를 넘기고 달력을 닫는다", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledPicker onValueChange={onValueChange} />);
    await user.click(
      screen.getByRole("button", { name: "날짜를 선택하세요." }),
    );

    await user.click(dayButton(9));
    // 첫 클릭 뒤에는 달력이 열려 있고, 아직 값을 넘기지 않음.
    expect(screen.getAllByRole("grid").length).toBeGreaterThan(0);
    expect(onValueChange).not.toHaveBeenCalled();

    await user.click(dayButton(13));
    const range = onValueChange.mock.lastCall?.[0];
    expect(range.to.getTime()).toBeGreaterThan(range.from.getTime());
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("범위가 이미 있으면 누른 날짜로 새로 시작한다", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        value={{ from: new Date(2026, 10, 1), to: new Date(2026, 10, 7) }}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button"));
    await user.click(screen.getByRole("button", { name: /11월 10일/ }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getAllByRole("grid").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /11월 12일/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({
      from: new Date(2026, 10, 10),
      to: new Date(2026, 10, 12),
    });
  });

  it("시작일보다 앞 날짜를 누르면 그 날짜로 새로 시작한다", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        value={{ from: new Date(2026, 10, 7), to: undefined }}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button"));
    await user.click(screen.getByRole("button", { name: /11월 3일/ }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /11월 5일/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({
      from: new Date(2026, 10, 3),
      to: new Date(2026, 10, 5),
    });
  });

  it("시작일만 누르고 닫으면 값을 넘기지 않고 기존 범위를 그대로 보인다", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        value={{ from: new Date(2026, 10, 1), to: new Date(2026, 10, 7) }}
        onValueChange={onValueChange}
      />,
    );
    const trigger = screen.getByRole("button");
    const before = trigger.textContent;
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: /11월 10일/ }));
    expect(trigger).not.toHaveTextContent("~");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger.textContent).toBe(before);
  });

  it("MO 폭에서는 한 달 달력을 아래 시트로 연다", async () => {
    stubWidth(false);
    const user = userEvent.setup();
    render(
      <DateRangePicker
        placeholder="날짜를 선택하세요."
        onValueChange={() => {}}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: "날짜를 선택하세요." }),
    );
    const sheet = await screen.findByRole("dialog");
    expect(sheet.querySelectorAll("[role=grid]")).toHaveLength(1);
  });
});
