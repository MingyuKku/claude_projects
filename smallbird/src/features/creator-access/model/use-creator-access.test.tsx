import { renderHook, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { useCreatorAccess } from "./use-creator-access";

import type { SessionViewModel } from "@/entities/session";
import type { ReactNode } from "react";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

const SUBSCRIPTIONS_PATH = "/mypage/subscription/subscriptions";
const MASTER_PATH = "/mypage/account/master";

function session(authority: SessionViewModel["authority"]): SessionViewModel {
  return {
    isAllowed: true,
    userIdx: 1,
    accountIdx: 1,
    threadUserIdx: 1,
    authority,
    service: "client",
    displayName: "테스터",
    identifier: "tester",
    email: "tester@example.com",
    profileImageUrl: null,
    permissions: {
      campaign: true,
      creatorMatching: true,
      creatorMarket: true,
      commerce: true,
      bigbirdMoney: true,
      purchaserQuestion: true,
      creatorQuestion: true,
    },
  };
}

function subscription(productType: string, status = "active") {
  return {
    id: "sub-1",
    productType,
    productName: "월 구독 상품",
    startedAt: "2026-12-01",
    endsAt: "2027-01-01",
    amount: 99999,
    paymentMethod: "card",
    cardKind: "credit",
    isCancelScheduled: false,
    status,
    nextRetryAt: null,
  };
}

function mockApi(subscriptions: unknown[] | Error, joined: string) {
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation((path: string) => {
      if (path === SUBSCRIPTIONS_PATH) {
        return subscriptions instanceof Error
          ? Promise.reject(subscriptions)
          : Promise.resolve(subscriptions);
      }
      if (path === MASTER_PATH) {
        return Promise.resolve({
          result: true,
          user: {
            identifier: "tester",
            email: "tester@example.com",
            certification: {
              certIdx: 1,
              name: "홍길동",
              phoneNumber: "01012345678",
            },
            created: joined,
          },
        });
      }
      return Promise.reject(new Error(`unexpected ${path}`));
    });
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      {children}
    </SWRConfig>
  );
}

async function resolveAccess(target: SessionViewModel | null) {
  const { result } = renderHook(() => useCreatorAccess(target), { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  return result.current;
}

describe("useCreatorAccess", () => {
  beforeEach(() => {
    // 타이머는 그대로 두고 지금 시각만 고정함.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
  });

  afterEach(() => vi.useRealTimers());

  it("비회원은 요청 없이 비회원 등급이고 상위 10명만 본다", async () => {
    mockApi([], "2026-12-09 10:00");

    const access = await resolveAccess(null);

    expect(access).toMatchObject({
      level: "guest",
      listLimit: 10,
      canViewDetail: false,
      canBookmark: false,
      canPropose: false,
    });
    expect(serverApiV3.get).not.toHaveBeenCalled();
  });

  it("Sub ID는 구독·가입일을 읽지 않고 제한하지 않는다", async () => {
    mockApi([], "2026-12-09 10:00");

    const access = await resolveAccess(session("SUB"));

    expect(access).toMatchObject({ level: "subscribed", listLimit: null });
    expect(serverApiV3.get).not.toHaveBeenCalled();
  });

  it("가입 7일 안이고 구독이 없으면 무료체험이라 제안만 못 한다", async () => {
    mockApi([], "2026-12-08 10:00");

    const access = await resolveAccess(session("MASTER"));

    expect(access).toMatchObject({
      level: "trial",
      listLimit: null,
      canViewDetail: true,
      canBookmark: true,
      canPropose: false,
    });
  });

  it("체험이 끝난 미구독 회원은 상위 10명 조회·상세만 된다", async () => {
    mockApi([subscription("recruit")], "2026-11-01 10:00");

    const access = await resolveAccess(session("MASTER"));

    expect(access).toMatchObject({
      level: "restricted",
      listLimit: 10,
      canViewDetail: true,
      canBookmark: false,
      canPropose: false,
    });
  });

  it("PICK형을 구독 중이면 체험이 끝났어도 전부 쓴다", async () => {
    mockApi([subscription("pick")], "2026-11-01 10:00");

    const access = await resolveAccess(session("MASTER"));

    expect(access).toMatchObject({
      level: "subscribed",
      listLimit: null,
      canPropose: true,
    });
  });

  it("구독을 읽지 못하면 막지 않는다", async () => {
    mockApi(new Error("boom"), "2026-11-01 10:00");

    const access = await resolveAccess(session("MASTER"));

    expect(access).toMatchObject({ level: "subscribed", listLimit: null });
  });
});
