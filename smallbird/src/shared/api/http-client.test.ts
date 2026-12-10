import { createHttpClient } from "./http-client";
import { useSubscriptionRequiredStore } from "./subscription-required";

describe("delete", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response("{}", { status: 200 })),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  function getRequest() {
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    return { url: String(url), init, headers: new Headers(init.headers) };
  }

  it("본문을 넘기면 JSON으로 보낸다", async () => {
    await createHttpClient("https://api.test").delete("/items", {
      body: { ids: [1] },
    });

    const { init, headers } = getRequest();
    expect(init.method).toBe("DELETE");
    expect(init.body).toBe(JSON.stringify({ ids: [1] }));
    expect(headers.get("Content-Type")).toContain("application/json");
  });

  it("본문 없이 쿼리만 넘기면 쿼리만 붙인다", async () => {
    await createHttpClient("https://api.test").delete("/items", {
      params: { id: 1 },
    });

    const { url, init } = getRequest();
    expect(url).toContain("/items?id=1");
    expect(init.body).toBeUndefined();
  });
});

describe("구독 필요 거절", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    useSubscriptionRequiredStore.getState().close();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  function reply(status: number, body: unknown) {
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify(body), { status })),
    );
  }

  it("403 SUBSCRIPTION_REQUIRED는 오류를 던지면서 공통 안내를 연다", async () => {
    reply(403, { result: false, reason: "SUBSCRIPTION_REQUIRED" });

    await expect(
      createHttpClient("https://api.test").get("/campaign/1/posting-guide"),
    ).rejects.toMatchObject({ status: 403 });

    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(true);
  });

  it("파일 내려받기가 거절돼도 연다", async () => {
    reply(403, { result: false, reason: "SUBSCRIPTION_REQUIRED" });

    await expect(
      createHttpClient("https://api.test").download("/file"),
    ).rejects.toMatchObject({ status: 403 });

    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(true);
  });

  it("호출한 쪽이 직접 안내한다고 하면 열지 않는다", async () => {
    reply(403, { result: false, reason: "SUBSCRIPTION_REQUIRED" });

    await expect(
      createHttpClient("https://api.test").post("/pay", undefined, {
        isSubscriptionRequiredHandled: true,
      }),
    ).rejects.toMatchObject({ status: 403 });

    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(false);
  });

  it.each([
    [403, { result: false, reason: "CAMPAIGN_ACCESS_DENIED" }],
    [400, { result: false, reason: "SUBSCRIPTION_REQUIRED" }],
    [500, { result: false }],
  ])("%i %j는 열지 않는다", async (status, body) => {
    reply(status, body);

    await expect(
      createHttpClient("https://api.test").get("/x"),
    ).rejects.toMatchObject({ status });

    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(false);
  });
});
