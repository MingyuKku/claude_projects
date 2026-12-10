import { render, screen } from "@testing-library/react";

import { AgeBarChart } from "./AgeBarChart";
import { DemographicCard } from "./DemographicCard";

describe("AgeBarChart", () => {
  it("10대부터 50대+까지 고정 순서로 그리고 가장 큰 비율을 전체 높이로 삼는다", () => {
    render(
      <AgeBarChart
        ageRatio={[
          { ageGroup: "30", ratio: 40 },
          { ageGroup: "20", ratio: 20 },
          { ageGroup: "50_PLUS", ratio: 10 },
        ]}
      />,
    );

    const bars = screen.getAllByRole("img");
    expect(bars.map((bar) => bar.getAttribute("aria-label"))).toEqual([
      "10대 0%",
      "20대 20%",
      "30대 40%",
      "40대 0%",
      "50대+ 10%",
    ]);
    expect(bars.map((bar) => bar.style.height)).toEqual([
      "0%",
      "50%",
      "100%",
      "0%",
      "25%",
    ]);
    expect(screen.getByText("50대+")).toBeInTheDocument();
  });

  it("모르는 연령대 코드는 무시한다", () => {
    render(
      <AgeBarChart
        ageRatio={[
          { ageGroup: "13-17", ratio: 90 },
          { ageGroup: "40", ratio: 30 },
        ]}
      />,
    );

    expect(screen.getAllByRole("img")).toHaveLength(5);
    expect(screen.getByRole("img", { name: "40대 30%" }).style.height).toBe(
      "100%",
    );
  });
});

describe("DemographicCard 연령대", () => {
  it("모르는 연령대 코드만 있으면 막대 대신 '-'를 보인다", () => {
    render(
      <DemographicCard
        genderRatio={null}
        ageRatio={[{ ageGroup: "13-17", ratio: 90 }]}
      />,
    );

    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });

  it("연령대 비율이 없거나 모두 0이면 막대 대신 '-'를 보인다", () => {
    const { rerender } = render(
      <DemographicCard genderRatio={null} ageRatio={null} />,
    );
    expect(screen.queryAllByRole("img")).toHaveLength(0);

    rerender(
      <DemographicCard
        genderRatio={null}
        ageRatio={[{ ageGroup: "20", ratio: 0 }]}
      />,
    );
    expect(screen.queryAllByRole("img")).toHaveLength(0);
    expect(screen.queryByText("준비 중인 기능입니다.")).not.toBeInTheDocument();
  });
});
