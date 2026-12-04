import { render, screen } from "@testing-library/react";

import { PlatformCell } from "./PlatformCell";

describe("PlatformCell", () => {
  it("서버가 X를 twitter로 주면 X 로고를 보인다", () => {
    const { container } = render(<PlatformCell platform="twitter" />);
    const { container: x } = render(<PlatformCell platform="x" />);

    expect(screen.queryByText("twitter")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      x.querySelector("img")?.getAttribute("src"),
    );
  });

  it("모르는 플랫폼은 받은 글자를 그대로 보인다", () => {
    render(<PlatformCell platform="threads" />);
    expect(screen.getByText("threads")).toBeInTheDocument();
  });
});
