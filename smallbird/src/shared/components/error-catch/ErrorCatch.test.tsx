import { render, screen } from "@testing-library/react";

import { ErrorCatch } from "./ErrorCatch";

class CatchableError extends Error {}

function Boom({ error }: { error: Error }): never {
  throw error;
}

const isCatchable = (error: unknown) => error instanceof CatchableError;

describe("ErrorCatch", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("맡은 오류는 fallback으로 바꾸고 바깥은 그대로 둔다", () => {
    render(
      <>
        <p>메뉴</p>
        <ErrorCatch isCatchable={isCatchable} fallback={<p>비어 있음</p>}>
          <Boom error={new CatchableError()} />
        </ErrorCatch>
      </>,
    );

    expect(screen.getByText("메뉴")).toBeInTheDocument();
    expect(screen.getByText("비어 있음")).toBeInTheDocument();
  });

  it("맡은 오류를 받으면 onCatch를 부르고, 맡지 않은 오류는 부르지 않는다", () => {
    const onCatch = vi.fn();
    render(
      <ErrorCatch
        isCatchable={isCatchable}
        onCatch={onCatch}
        fallback={<p>비어 있음</p>}
      >
        <Boom error={new CatchableError()} />
      </ErrorCatch>,
    );
    expect(onCatch).toHaveBeenCalledTimes(1);

    const other = vi.fn();
    render(
      <ErrorCatch isCatchable={() => false} onCatch={other} fallback={null}>
        <p>정상</p>
      </ErrorCatch>,
    );
    expect(other).not.toHaveBeenCalled();
  });

  it("맡지 않은 오류는 바깥 바운더리로 다시 던진다", () => {
    class Outer extends ErrorCatch {}
    render(
      <Outer isCatchable={() => true} fallback={<p>바깥 처리</p>}>
        <ErrorCatch isCatchable={isCatchable} fallback={<p>안쪽 처리</p>}>
          <Boom error={new Error("다른 오류")} />
        </ErrorCatch>
      </Outer>,
    );

    expect(screen.getByText("바깥 처리")).toBeInTheDocument();
    expect(screen.queryByText("안쪽 처리")).not.toBeInTheDocument();
  });

  it("key가 바뀌면 오류 상태를 버리고 다시 그린다", () => {
    function Page({ step, fail }: { step: string; fail: boolean }) {
      return (
        <ErrorCatch
          key={step}
          isCatchable={isCatchable}
          fallback={<p>비어 있음</p>}
        >
          {fail ? <Boom error={new CatchableError()} /> : <p>{step} 화면</p>}
        </ErrorCatch>
      );
    }

    const { rerender } = render(<Page step="a" fail />);
    expect(screen.getByText("비어 있음")).toBeInTheDocument();

    rerender(<Page step="b" fail={false} />);
    expect(screen.getByText("b 화면")).toBeInTheDocument();
  });
});
