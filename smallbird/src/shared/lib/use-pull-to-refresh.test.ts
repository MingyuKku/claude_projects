import { act, fireEvent, renderHook } from "@testing-library/react";

import {
  PULL_TO_REFRESH_THRESHOLD,
  pullRefreshAreaProps,
  usePullToRefresh,
} from "./use-pull-to-refresh";

// 손가락이 움직인 거리의 절반만 내려오고 처음 8px은 당기기 판정에 쓰므로, 기준을 넘기려면 그 두 배보다 더 움직여야 함.
const PAST_THRESHOLD = PULL_TO_REFRESH_THRESHOLD * 2 + 40;
const SHORT_OF_THRESHOLD = PULL_TO_REFRESH_THRESHOLD;

function setup({
  isEnabled = true,
  scrollTop = 0,
  isOverflowing = false,
  onRefresh = vi.fn(),
}: {
  isEnabled?: boolean;
  scrollTop?: number;
  isOverflowing?: boolean;
  onRefresh?: () => Promise<unknown> | void;
} = {}) {
  const container = document.createElement("div");
  const scroller = document.createElement("div");
  scroller.style.overflowY = "auto";
  let currentScrollTop = scrollTop;
  Object.defineProperties(scroller, {
    scrollTop: {
      get: () => currentScrollTop,
      set: (value: number) => (currentScrollTop = value),
    },
    scrollHeight: { value: isOverflowing ? 1000 : 300 },
    clientHeight: { value: 300 },
  });
  const item = document.createElement("p");
  scroller.append(item);
  container.append(scroller);
  const indicator = document.createElement("div");
  document.body.append(container, indicator);
  const containerRef = { current: container };
  const indicatorRef = { current: indicator };
  const hook = renderHook(() =>
    usePullToRefresh({ containerRef, indicatorRef, isEnabled, onRefresh }),
  );
  return { scroller, item, indicator, onRefresh, hook };
}

function touchStart(target: Element) {
  act(() => {
    fireEvent.touchStart(target, { touches: [{ clientX: 0, clientY: 100 }] });
  });
}

function touchMove(target: Element, movedY: number, movedX = 0) {
  act(() => {
    fireEvent.touchMove(target, {
      touches: [{ clientX: movedX, clientY: 100 + movedY }],
    });
  });
}

function pull(target: Element, movedY: number, { movedX = 0 } = {}) {
  touchStart(target);
  touchMove(target, movedY / 2, movedX / 2);
  touchMove(target, movedY, movedX);
}

function release(target: Element) {
  act(() => {
    fireEvent.touchEnd(target, { touches: [] });
  });
}

function nextFrames(count: number) {
  return act(async () => {
    for (let i = 0; i < count; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
}

afterEach(() => document.body.replaceChildren());

describe("usePullToRefresh 갱신이 끝났을 때", () => {
  afterEach(() => vi.useRealTimers());

  async function pullAndRelease(onRefresh: () => Promise<unknown>) {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { item, hook } = setup({ onRefresh });
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(hook.result.current.phase).toBe("refreshing");
    return hook;
  }

  it("갱신이 끝나도 최소 시간은 보이다가 제자리로 돌아간다", async () => {
    const hook = await pullAndRelease(() => Promise.resolve());

    await act(() => vi.advanceTimersByTimeAsync(599));
    expect(hook.result.current.phase).toBe("refreshing");
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(hook.result.current.phase).toBe("idle");
  });

  it("갱신이 오래 걸리면 끝날 때까지 유지한다", async () => {
    let finish = () => {};
    const hook = await pullAndRelease(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );

    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(hook.result.current.phase).toBe("refreshing");
    finish();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(hook.result.current.phase).toBe("idle");
  });

  it("갱신이 실패해도 표시가 남지 않는다", async () => {
    const hook = await pullAndRelease(() => Promise.reject(new Error("fail")));

    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(hook.result.current.phase).toBe("idle");
  });
});

describe("usePullToRefresh", () => {
  it("맨 위에서 기준을 넘게 당겼다 놓으면 새로고침한다", async () => {
    const { item, indicator, onRefresh, hook } = setup();
    pull(item, PAST_THRESHOLD);
    expect(hook.result.current.phase).toBe("ready");
    await nextFrames(1);
    expect(indicator.style.getPropertyValue("--ptr-progress")).toBe("1");
    release(item);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(hook.result.current.phase).toBe("refreshing");
  });

  it("기준 전에 놓으면 새로고침하지 않고 제자리로 돌아간다", async () => {
    const { item, indicator, onRefresh, hook } = setup();
    pull(item, SHORT_OF_THRESHOLD);
    expect(hook.result.current.phase).toBe("pulling");
    release(item);
    await nextFrames(1);
    expect(onRefresh).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe("idle");
    expect(indicator.style.getPropertyValue("--ptr-distance")).toBe("0");
  });

  it("손가락 아래 스크롤 영역이 내려가 있으면 당기기가 아니라 스크롤이다", () => {
    const { item, onRefresh, hook } = setup({ scrollTop: 120 });
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(hook.result.current.phase).toBe("idle");
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("맨 위에서 튕기는 중(scrollTop 음수)에 댄 손가락은 맨 위로 올리려는 스크롤이다", () => {
    const { item, onRefresh, hook } = setup({ scrollTop: -12 });
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(hook.result.current.phase).toBe("idle");
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("관성 스크롤이 멈추기 전에 댄 손가락은 받지 않고, 멈춘 뒤에는 받는다", async () => {
    const { scroller, item, onRefresh } = setup();
    act(() => {
      fireEvent.scroll(scroller);
    });
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(onRefresh).not.toHaveBeenCalled();

    await nextFrames(3);
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("브라우저가 스크롤 영역을 늘이면(iOS) 손가락 거리 대신 늘어난 양을 따라간다", async () => {
    const { scroller, item, indicator, onRefresh, hook } = setup({
      isOverflowing: true,
    });
    touchStart(item);
    scroller.scrollTop = -4;
    touchMove(item, 20);
    scroller.scrollTop = -30;
    act(() => {
      fireEvent.scroll(scroller);
    });
    await nextFrames(1);
    expect(indicator.style.getPropertyValue("--ptr-distance")).toBe("30");
    expect(hook.result.current.phase).toBe("pulling");

    // 손가락은 조금만 더 움직였어도 늘어난 양이 기준을 넘으면 준비 상태가 됨.
    touchMove(item, 40);
    scroller.scrollTop = -(PULL_TO_REFRESH_THRESHOLD + 4);
    act(() => {
      fireEvent.scroll(scroller);
    });
    expect(hook.result.current.phase).toBe("ready");
    release(item);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("당기기 시작할 때는 늘어나지 않았다가 도중에 늘어나기 시작해도 늘어난 양을 따라간다", async () => {
    const { scroller, item, indicator, hook } = setup({ isOverflowing: true });
    // 시작 판정 순간에는 브라우저가 아직 늘이지 않아 scrollTop이 0임. 이때 손가락 거리를 따라가기 시작함.
    pull(item, 60);
    await nextFrames(1);
    expect(indicator.style.getPropertyValue("--ptr-distance")).toBe("26");

    // 그 뒤 브라우저가 늘이기 시작하면 스피너는 손가락이 아니라 내용이 내려온 만큼만 따라가야 겹치지 않음.
    scroller.scrollTop = -40;
    act(() => {
      fireEvent.scroll(scroller);
    });
    await nextFrames(1);
    expect(indicator.style.getPropertyValue("--ptr-distance")).toBe("40");

    // 이후 손가락이 더 움직여도 손가락 거리로 되돌아가지 않음.
    touchMove(item, 400);
    await nextFrames(1);
    expect(indicator.style.getPropertyValue("--ptr-distance")).toBe("40");
    expect(hook.result.current.phase).toBe("pulling");
  });

  it("당기는 중에 손가락 아래 요소가 다시 그려져 빠져도 손을 떼면 표시가 사라진다", async () => {
    const { item, indicator, onRefresh, hook } = setup();
    pull(item, SHORT_OF_THRESHOLD);
    item.remove();
    release(item);
    await nextFrames(1);
    expect(onRefresh).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe("idle");
    expect(indicator.style.getPropertyValue("--ptr-progress")).toBe("0");
  });

  it("정리되지 않은 손짓이 남아 있으면 다음 터치에서 표시를 지운다", async () => {
    const { scroller, item, indicator, hook } = setup();
    pull(item, SHORT_OF_THRESHOLD);
    // 손 떼는 이벤트를 받지 못한 채, 내려간 목록에 다음 손가락이 닿음.
    scroller.scrollTop = 200;
    touchStart(item);
    await nextFrames(1);
    expect(hook.result.current.phase).toBe("idle");
    expect(indicator.style.getPropertyValue("--ptr-progress")).toBe("0");
  });

  it("화면이 새로고침 자리를 정했으면 그 밖의 고정 줄에서 당겨도 받지 않는다", () => {
    const { scroller, item, onRefresh } = setup();
    for (const [name, value] of Object.entries(pullRefreshAreaProps)) {
      scroller.setAttribute(name, value);
    }
    const toolbar = document.createElement("div");
    scroller.before(toolbar);

    pull(toolbar, PAST_THRESHOLD);
    release(toolbar);
    expect(onRefresh).not.toHaveBeenCalled();

    pull(item, PAST_THRESHOLD);
    release(item);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("표시는 새로고침 자리의 위쪽 끝에서 나온다(고정 줄 위가 아님)", () => {
    const { scroller, item, indicator } = setup();
    for (const [name, value] of Object.entries(pullRefreshAreaProps)) {
      scroller.setAttribute(name, value);
    }
    const container = scroller.parentElement!;
    container.getBoundingClientRect = () => new DOMRect(0, 52, 390, 700);
    scroller.getBoundingClientRect = () => new DOMRect(0, 140, 390, 560);

    touchStart(item);
    expect(indicator.style.getPropertyValue("--ptr-top")).toBe("88px");
    expect(indicator.style.getPropertyValue("--ptr-width")).toBe("390px");
  });

  it("가로로 넘기는 손짓은 당기기로 보지 않는다", () => {
    const { item, onRefresh } = setup();
    pull(item, 60, { movedX: 200 });
    release(item);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("위로 미는 손짓은 당기기로 보지 않는다", () => {
    const { item, onRefresh } = setup();
    pull(item, -PAST_THRESHOLD);
    release(item);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("손짓이 취소되면 새로고침하지 않는다", () => {
    const { item, onRefresh, hook } = setup();
    pull(item, PAST_THRESHOLD);
    act(() => {
      fireEvent.touchCancel(item, { touches: [] });
    });
    expect(hook.result.current.phase).toBe("idle");
    release(item);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("입력칸에 포커스가 있으면(키보드가 떠 있을 수 있음) 받지 않는다", () => {
    const { item, onRefresh } = setup();
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("꺼져 있으면 받지 않는다", () => {
    const { item, onRefresh } = setup({ isEnabled: false });
    pull(item, PAST_THRESHOLD);
    release(item);
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
