import { renderHook, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { resetCampaignListChanges } from "../model/list-changes";
import { deleteCampaign } from "./campaign-api";
import { completeCampaignDemo } from "./campaign-detail-api";
import { useCopySources } from "./use-copy-sources";

import type * as SharedApi from "@/shared/api";
import type { ReactNode } from "react";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  serverApiV3: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const mockGet = vi.mocked(serverApiV3.get);

const PAGE_SIZE = 6;
const TOTAL = PAGE_SIZE * 2;
/** 2페이지 첫 캠페인. */
const SECOND_PAGE_IDX = PAGE_SIZE + 1;
const QUERY = {
  serviceType: "PICK",
  productType: "BRAND",
  excludeCampaignIdx: 100,
  keyword: "",
} as const;

function item(campaignIdx: number) {
  return {
    campaignIdx,
    campaignCode: `PB-${campaignIdx}`,
    serviceType: "PICK",
    productType: "BRAND",
    status: "DRAFT",
    name: `캠페인 ${campaignIdx}`,
    createdDate: "2026-11-16 10:00:00",
  };
}

function pageResponse(page: number) {
  const first = (page - 1) * PAGE_SIZE;
  return {
    list: Array.from({ length: PAGE_SIZE }, (_, i) => item(first + i + 1)),
    count: TOTAL,
    currentPage: page,
    entrySize: PAGE_SIZE,
  };
}

function requestedPages() {
  return mockGet.mock.calls.map(
    ([, options]) => (options as { params: { page: number } }).params.page,
  );
}

// 요청이 더 나가지 않는지까지 보려고 잠시 기다린 뒤 확인함.
async function expectRequestedPages(pages: number[]) {
  if (pages.length > 0) {
    await waitFor(() => expect(requestedPages()).toEqual(pages));
  }
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(requestedPages()).toEqual(pages);
}

function setup() {
  const cache = new Map();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SWRConfig value={{ provider: () => cache, dedupingInterval: 0 }}>
      {children}
    </SWRConfig>
  );
  return () => renderHook(() => useCopySources(QUERY), { wrapper });
}

// 2페이지까지 이어 읽은 뒤 패널을 닫음.
async function loadTwoPagesAndClose(mount: ReturnType<typeof setup>) {
  const view = mount();
  await waitFor(() => expect(view.result.current.records).toHaveLength(6));
  view.result.current.loadMore();
  await waitFor(() => expect(view.result.current.records).toHaveLength(12));
  view.unmount();
  mockGet.mockClear();
}

beforeEach(() => {
  resetCampaignListChanges();
  vi.resetAllMocks();
  mockGet.mockImplementation((_path, options) =>
    Promise.resolve(
      pageResponse((options as { params: { page: number } }).params.page),
    ),
  );
  vi.mocked(serverApiV3.post).mockResolvedValue(undefined);
  vi.mocked(serverApiV3.delete).mockResolvedValue(undefined);
});

describe("이전 캠페인 불러오기 목록을 다시 열 때 다시 읽기", () => {
  it("직접 변경이 없으면 요청하지 않는다", async () => {
    const mount = setup();
    await loadTwoPagesAndClose(mount);

    mount();

    await expectRequestedPages([]);
  });

  it("내용만 바뀐 캠페인은 그 캠페인이 있는 페이지만 다시 읽는다", async () => {
    const mount = setup();
    await loadTwoPagesAndClose(mount);
    await completeCampaignDemo(SECOND_PAGE_IDX);

    mount();

    await expectRequestedPages([2]);
  });

  it("캠페인을 지우면 지운 캠페인이 남지 않게 읽어 둔 페이지를 모두 다시 읽는다", async () => {
    const mount = setup();
    await loadTwoPagesAndClose(mount);
    await deleteCampaign(1);

    mount();

    await expectRequestedPages([1, 2]);
  });
});
