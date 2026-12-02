import {
  transformDeliveryDetail,
  transformVisitDetail,
} from "./transform-fulfillment";

import type {
  DeliveryDetailResponse,
  VisitDetailResponse,
} from "../model/fulfillment-schema";

function deliveryDetail(
  patch: Partial<DeliveryDetailResponse> = {},
): DeliveryDetailResponse {
  return {
    platformIdx: 1,
    platformId: "harukim",
    nickname: "김하루",
    profileImageUrl: null,
    productName: "그린프로폴리스 앰플 50ml",
    quantity: "1개",
    productImageUrl: null,
    productPrice: 42000,
    platformUrl: null,
    lastCheckedAt: "2024-12-01T15:30:00",
    deliveryCompany: "CJ대한통운",
    invoiceNumber: "678901234567",
    deliveryStatus: "IN_TRANSIT",
    progressStage: 1,
    ...patch,
  };
}

function visitDetail(
  patch: Partial<VisitDetailResponse> = {},
): VisitDetailResponse {
  return {
    platformIdx: 1,
    platformId: "harukim",
    nickname: "김하루",
    profileImageUrl: null,
    platformUrl: null,
    storeName: "강남 플래그십 스토어",
    storeAddress: "서울특별시 강남구",
    scheduledDate: "2025-05-31",
    visitStatus: "COMPLETED",
    visitedAt: "2025-05-31T14:23:18",
    ...patch,
  };
}

describe("transformDeliveryDetail", () => {
  it("아는 배송 상태는 그대로 쓰고 서버 값도 남긴다", () => {
    const detail = transformDeliveryDetail(deliveryDetail());
    expect(detail.status).toBe("IN_TRANSIT");
    expect(detail.rawStatus).toBe("IN_TRANSIT");
  });

  it("모르는 배송 상태는 status를 null로 두고 서버 값을 rawStatus로 남긴다", () => {
    const detail = transformDeliveryDetail(
      deliveryDetail({ deliveryStatus: "RETURNED" }),
    );
    expect(detail.status).toBeNull();
    expect(detail.rawStatus).toBe("RETURNED");
  });

  it.each([
    [-1, 0],
    [0, 0],
    [3, 3],
    [9, 3],
  ])("진행 단계 %i는 0~3 안으로 맞춰 %i가 된다", (stage, expected) => {
    expect(
      transformDeliveryDetail(deliveryDetail({ progressStage: stage }))
        .progressStage,
    ).toBe(expected);
  });
});

describe("transformVisitDetail", () => {
  it("모르는 방문 상태는 status를 null로 두고 서버 값을 남긴다", () => {
    const detail = transformVisitDetail(
      visitDetail({ visitStatus: "NO_SHOW" }),
    );
    expect(detail.status).toBeNull();
    expect(detail.rawStatus).toBe("NO_SHOW");
  });
});
