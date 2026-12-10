import { describe, expect, it } from "vitest";

import { resolveMemberLevel } from "./access";

import type { Subscription } from "@/entities/subscription";

function subscription(overrides: Partial<Subscription>): Subscription {
  return {
    id: "1",
    type: "pick",
    productName: "PICK",
    billingPeriod: "monthly",
    startedAt: "2026-12-01",
    endsAt: "2027-01-01",
    amount: 0,
    paymentMethod: "card",
    cardKind: null,
    isCancelScheduled: false,
    status: "active",
    nextRetryAt: null,
    ...overrides,
  };
}

const JOINED_AT = new Date(2026, 11, 1);

describe("resolveMemberLevel", () => {
  it("PICK형을 구독 중이면 가입일과 상관없이 구독자", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [subscription({})],
        joinedAt: new Date(2026, 0, 1),
        now: new Date(2026, 11, 10),
      }),
    ).toBe("subscribed");
  });

  it("해지 예정인 PICK형은 종료일까지 구독자", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [subscription({ status: "cancelScheduled" })],
        joinedAt: new Date(2026, 0, 1),
        now: new Date(2026, 11, 10),
      }),
    ).toBe("subscribed");
  });

  it("결제가 실패한 PICK형은 구독으로 보지 않음", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [subscription({ status: "paymentFailed" })],
        joinedAt: new Date(2026, 0, 1),
        now: new Date(2026, 11, 10),
      }),
    ).toBe("restricted");
  });

  it("모집형만 구독해도 PICK형 구독자는 아님", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [subscription({ type: "recruit" })],
        joinedAt: new Date(2026, 0, 1),
        now: new Date(2026, 11, 10),
      }),
    ).toBe("restricted");
  });

  it("가입한 날을 포함해 7일째 마지막 시각까지 무료체험", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [],
        joinedAt: JOINED_AT,
        now: new Date(2026, 11, 7, 23, 59, 59),
      }),
    ).toBe("trial");
  });

  it("8일째 0시부터 체험 종료", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [],
        joinedAt: JOINED_AT,
        now: new Date(2026, 11, 8, 0, 0, 0),
      }),
    ).toBe("restricted");
  });

  it("가입일을 모르면 체험 중으로 보지 않음", () => {
    expect(
      resolveMemberLevel({
        subscriptions: [],
        joinedAt: null,
        now: new Date(2026, 11, 2),
      }),
    ).toBe("restricted");
  });
});
