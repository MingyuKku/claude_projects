import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";

import { useProgressListParams } from "./use-progress-list-params";

import type { ReactNode } from "react";

const STATUSES = [
  "NOT_SHIPPED",
  "PREPARING",
  "IN_TRANSIT",
  "DELIVERED",
] as const;
const isDeliveryStatus = (value: string): value is (typeof STATUSES)[number] =>
  (STATUSES as readonly string[]).includes(value);

function renderParams(search: string) {
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[`/delivery${search}`]}>
        {children}
      </MemoryRouter>
    );
  }

  return renderHook(
    () => ({
      params: useProgressListParams(isDeliveryStatus),
      location: useLocation(),
    }),
    { wrapper },
  );
}

describe("useProgressListParams", () => {
  it("주소 쿼리에서 검색어·상태·쪽·개수를 읽는다", () => {
    const { result } = renderParams("?q=하루&status=IN_TRANSIT&page=3&size=20");
    expect(result.current.params.keyword).toBe("하루");
    expect(result.current.params.status).toBe("IN_TRANSIT");
    expect(result.current.params.page).toBe(3);
    expect(result.current.params.pageSize).toBe(20);
  });

  it("모르는 상태·허용되지 않은 개수·잘못된 쪽은 기본값으로 본다", () => {
    const { result } = renderParams("?status=UNKNOWN&size=999&page=-2");
    expect(result.current.params.status).toBeNull();
    expect(result.current.params.pageSize).toBe(10);
    expect(result.current.params.page).toBe(1);
  });

  it("상태를 바꾸면 쪽을 지워 처음 쪽으로 돌아간다", () => {
    const { result } = renderParams("?page=3");
    act(() => result.current.params.setStatus("DELIVERED"));
    const query = new URLSearchParams(result.current.location.search);
    expect(query.get("status")).toBe("DELIVERED");
    expect(query.has("page")).toBe(false);
  });

  it("검색어 앞뒤 공백을 지우고, 빈 검색어면 쿼리에서 뺀다", () => {
    const { result } = renderParams("?q=old&page=2");
    act(() => result.current.params.setKeyword("  하루  "));
    expect(new URLSearchParams(result.current.location.search).get("q")).toBe(
      "하루",
    );
    act(() => result.current.params.setKeyword("   "));
    const query = new URLSearchParams(result.current.location.search);
    expect(query.has("q")).toBe(false);
    expect(query.has("page")).toBe(false);
  });

  it("새로고침(reset)은 검색어·상태·쪽을 지우고 개수는 남긴다", () => {
    const { result } = renderParams("?q=하루&status=DELIVERED&page=2&size=30");
    act(() => result.current.params.reset());
    expect(result.current.location.search).toBe("?size=30");
  });
});
