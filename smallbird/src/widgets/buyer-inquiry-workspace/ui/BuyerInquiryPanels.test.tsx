import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import { BuyerInquiryPanels } from "./BuyerInquiryPanels";

import type { BuyerInquiryViewModel } from "@/entities/inquiry";

const flags = vi.hoisted(() => ({ isWriteEnabled: true }));
vi.mock("../model/constants", () => ({
  get IS_BUYER_WRITE_ENABLED() {
    return flags.isWriteEnabled;
  },
}));
vi.mock("@/shared/api", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    serverApiV3: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

const inquiry: BuyerInquiryViewModel = {
  key: "purchaser-501",
  inquiryIdx: 501,
  source: "purchaser",
  status: "done",
  campaignIdx: 10,
  orderNumber: "20261001-0001",
  writerName: "김하루",
  body: "마지막 메시지",
  writeTime: new Date("2026-10-01T10:00"),
  threadUserIdx: 77,
  userIdx: null,
  sequence: null,
  preview: "마지막 메시지",
  lastActivityAt: new Date("2026-10-01T10:00"),
  hasUnread: false,
  brandName: null,
  campaignName: null,
  shopName: null,
  creatorNickname: null,
};

const message = (
  messageIdx: number,
  body: string,
  isUserMessage: boolean,
  writeTime: string,
) => ({
  messageIdx,
  threadIdx: 1,
  body,
  userIdx: isUserMessage ? 1 : 77,
  sequence: null,
  attachmentIdx: null,
  writeTime,
  readTime: null,
  modifyTime: null,
  deleteTime: null,
  identifier: "mgkang",
  isUserMessage,
  fileName: null,
  fileSize: null,
  fileType: null,
  auto: false,
});

// GET /v3/help/thread는 스레드별 배열. 목록 행(inquiryIdx 501)과 같은 스레드만 화면에 보임.
const threadOf = (messages: unknown[], threadIdx = 501) => ({
  result: true,
  data: [
    {
      threadIdx,
      sequence: 1,
      viewing: null,
      toUserIdx: 1,
      fmUserIdx: 77,
      campaignIdx: 10,
      finishTime: null,
      created: "2026-10-01T10:00:00",
      boardType: true,
      status: "WAITING",
      messages,
    },
  ],
});

const detail = {
  result: true,
  writerName: "김하루",
  email: "haru@email.com",
  phoneNumber: "010-1234-1234",
  orderNumber: "20261001-0001",
  orderDate: "2026-10-01",
  paymentAmount: 39800,
  campaignType: "퍼포먼스형",
  campaignCode: "C-100",
  shopCode: "S-9",
  progressStatus: "구매중",
  progressStartDate: "2026.10.01",
  progressEndDate: "2026.10.31",
  influencerPlatform: "instagram",
  influencerAccountLink: "https://instagram.com/bigbird",
  influencerNickname: "gang33431",
  mainImageUrl: null,
  brandName: "빅버드",
  productName: "여섯별 스킨케어 세트",
};

beforeEach(() => {
  flags.isWriteEnabled = true;
  vi.mocked(serverApiV3.get).mockReset();
  vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
    if (path === "/help/thread")
      return threadOf([
        message(1, "배송이 언제 되나요?", false, "2026-10-01T10:00:00"),
        message(2, "오늘 발송합니다.", true, "2026-10-01T11:00:00"),
      ]);
    return detail;
  });
});

function renderPanels(
  threadUserIdx?: number,
  target: BuyerInquiryViewModel = inquiry,
  onChangeStatus?: () => void,
  state?: unknown,
  onRead?: () => void,
) {
  const router = createMemoryRouter(
    [
      {
        path: ROUTES.customerCenterBuyerThread,
        element: (
          <BuyerInquiryPanels
            inquiry={target}
            threadUserIdx={threadUserIdx}
            onChangeStatus={onChangeStatus}
            onRead={onRead}
          />
        ),
      },
      { path: ROUTES.customerCenterBuyer, element: <p>문의 목록 화면</p> },
    ],
    {
      initialEntries: [
        {
          pathname: "/customer-center/buyer/purchaser-501",
          search: "?status=done",
          state,
        },
      ],
    },
  );
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <RouterProvider router={router} />
    </SWRConfig>,
  );
  return router;
}

describe("크리에이터 문의 상담 종료", () => {
  const creator: BuyerInquiryViewModel = {
    ...inquiry,
    key: "creator-2092",
    inquiryIdx: 2092,
    source: "creator",
    status: "consulting",
  };

  // 종료 버튼은 이 스레드가 실제로 실시간(boardType false·안 끝남)일 때만 보임.
  const mockThread = (overrides: Record<string, unknown>) =>
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path !== "/help/thread") return detail;
      const base = threadOf([], 2092);
      return { ...base, data: [{ ...base.data[0], ...overrides }] };
    });

  it("실시간 상담 중이면 상담 종료로 그 스레드를 끝내고 목록을 다시 받게 한다", async () => {
    mockThread({ boardType: false });
    vi.mocked(serverApiV3.put).mockResolvedValue({ result: true });
    const onChangeStatus = vi.fn();
    renderPanels(77, creator, onChangeStatus);
    await userEvent.click(
      await screen.findByRole("button", { name: "상담 종료" }),
    );
    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/help/thread/2092",
        undefined,
        { headers: { "X-Device-Id": expect.any(String) } },
      ),
    );
    await waitFor(() => expect(onChangeStatus).toHaveBeenCalled());
  });

  it("상대가 상담을 요청 중(수락 전)이면 상담 종료 버튼이 비활성이라 끝낼 수 없다", async () => {
    mockThread({ boardType: false });
    vi.mocked(serverApiV3.put).mockReset();
    renderPanels(77, { ...creator, status: "requested" });
    const button = await screen.findByRole("button", { name: "상담 종료" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(serverApiV3.put).not.toHaveBeenCalled();
  });

  it("실시간 문의는 직접 열어도 수락(realtime/accept)을 보내지 않는다", async () => {
    mockThread({ boardType: false });
    vi.mocked(serverApiV3.put).mockReset();
    vi.mocked(serverApiV3.put).mockResolvedValue({ result: true });
    // 예전에 "열면 수락"을 켜던 이동 표시가 붙어 있어도 열기만으로는 아무것도 보내지 않음.
    renderPanels(77, creator, undefined, { openedByUser: true });
    // 실시간 상담 중으로 열렸는지(상담 종료 버튼)를 확인한 뒤 수락이 없었는지 봄.
    await screen.findByRole("button", { name: "상담 종료" });
    expect(serverApiV3.put).not.toHaveBeenCalled();
  });

  it("목록 상태가 상담 중이어도 스레드가 일반(boardType true)이면 버튼이 없다", async () => {
    mockThread({ boardType: true });
    renderPanels(77, creator);
    await screen.findByText("김하루");
    await waitFor(() =>
      expect(serverApiV3.get).toHaveBeenCalledWith(
        "/help/thread",
        expect.anything(),
      ),
    );
    expect(screen.queryByRole("button", { name: "상담 종료" })).toBeNull();
  });

  it("끝난 스레드(finishTime 있음)면 실시간이어도 버튼이 없다", async () => {
    mockThread({ boardType: false, finishTime: "2026-10-01T12:00:00" });
    renderPanels(77, creator);
    await screen.findByText("김하루");
    await waitFor(() =>
      expect(serverApiV3.get).toHaveBeenCalledWith(
        "/help/thread",
        expect.anything(),
      ),
    );
    expect(screen.queryByRole("button", { name: "상담 종료" })).toBeNull();
  });

  it("실시간 상담 중이 아니면 버튼이 없다", async () => {
    renderPanels(77, { ...creator, status: "done" });
    await screen.findByText("김하루");
    expect(screen.queryByRole("button", { name: "상담 종료" })).toBeNull();
  });
});

describe("크리에이터 문의 답장 입력창", () => {
  const creator: BuyerInquiryViewModel = {
    ...inquiry,
    key: "creator-2092",
    inquiryIdx: 2092,
    source: "creator",
  };

  // 문의 inquiryIdx = 제안 threadIdx로 매칭 채팅함 목록의 제안을 찾음.
  const mockProposal = (status: string) =>
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path === "/help/thread") return threadOf([], 2092);
      if (path === "/matching/influencer/proposal")
        return {
          result: true,
          data: [
            {
              proposalIdx: 9,
              threadIdx: 2092,
              campaignIdx: 10,
              platformIdx: 1,
              platformId: "haru",
              nickname: "김하루",
              profileImageUrl: null,
              targetIsMember: true,
              status,
              awaitingResponseFrom: null,
              round: 0,
              amount: 300000,
              responseDeadline: null,
              lastMessageAt: null,
              lastMessageBody: null,
              hasUnread: false,
            },
          ],
        };
      return detail;
    });

  it.each(["REJECTED", "PROPOSED"])(
    "제안이 %s이면 답장 입력창이 없다",
    async (status) => {
      mockProposal(status);
      renderPanels(77, creator);
      await screen.findByText("김하루");
      await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    },
  );

  it.each(["ACCEPTED", "NEGOTIATING"])(
    "제안이 %s이면 답장 입력창이 있다",
    async (status) => {
      mockProposal(status);
      renderPanels(77, creator);
      await waitFor(() =>
        expect(serverApiV3.get).toHaveBeenCalledWith(
          "/matching/influencer/proposal",
          expect.anything(),
        ),
      );
      expect(await screen.findByRole("textbox")).toBeInTheDocument();
    },
  );
});

describe("구매자 문의 오른쪽 패널", () => {
  it("안 읽은 문의를 열어 대화를 받으면 읽음 처리된 뒤 목록을 한 번 다시 받게 한다", async () => {
    const onRead = vi.fn();
    renderPanels(
      77,
      { ...inquiry, hasUnread: true },
      undefined,
      undefined,
      onRead,
    );
    // 대화를 받기 전에는 목록을 다시 받지 않음(읽기 전 값이 남기 때문)
    expect(onRead).not.toHaveBeenCalled();
    expect(await screen.findByText("배송이 언제 되나요?")).toBeInTheDocument();
    await waitFor(() => expect(onRead).toHaveBeenCalledOnce());
    expect(
      vi.mocked(serverApiV3.get).mock.calls.map(([path]) => path),
    ).toContain("/help/thread");
  });

  it("이미 읽은 문의를 열 때는 목록을 다시 받지 않는다", async () => {
    const onRead = vi.fn();
    renderPanels(
      77,
      { ...inquiry, hasUnread: false },
      undefined,
      undefined,
      onRead,
    );
    expect(await screen.findByText("배송이 언제 되나요?")).toBeInTheDocument();
    expect(onRead).not.toHaveBeenCalled();
  });

  it("구매자↔광고주 대화를 시간순으로 보여 주고 type=client로 조회한다", async () => {
    renderPanels();
    expect(await screen.findByText("배송이 언제 되나요?")).toBeInTheDocument();
    expect(screen.getByText("오늘 발송합니다.")).toBeInTheDocument();
    // 내 말풍선 위에는 보낸 광고주 계정 id가 보입니다.
    expect(screen.getByText("mgkang")).toBeInTheDocument();
    expect(serverApiV3.get).toHaveBeenCalledWith("/help/thread", {
      params: { threadUserIdx: 77, type: "client", campaignIdx: 10 },
    });
    const texts = screen
      .getAllByText(/배송이 언제 되나요\?|오늘 발송합니다\./)
      .map((element) => element.textContent);
    expect(texts).toEqual(["배송이 언제 되나요?", "오늘 발송합니다."]);
  });

  it("같은 구매자·캠페인의 다른 스레드(별개 문의) 메시지는 보이지 않는다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path !== "/help/thread") return detail;
      return {
        result: true,
        data: [
          ...threadOf(
            [message(9, "다른 문의 내용", false, "2026-10-01T09:00:00")],
            400,
          ).data,
          ...threadOf([
            message(1, "이 문의 내용", false, "2026-10-01T10:00:00"),
          ]).data,
        ],
      };
    });
    renderPanels();
    expect(await screen.findByText("이 문의 내용")).toBeInTheDocument();
    expect(screen.queryByText("다른 문의 내용")).not.toBeInTheDocument();
  });

  it("구매자 앱이 보낸 캠페인 JSON auto 메시지는 대화에 그리지 않는다", async () => {
    const campaignJson = JSON.stringify({
      brandName: "엘지",
      campaignCode: "L-1",
      mainImageUrl: null,
      productName: "냉장고",
    });
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path !== "/help/thread") return detail;
      return threadOf([
        {
          ...message(1, campaignJson, false, "2026-10-01T10:00:00"),
          auto: true,
        },
        message(2, "배송이 언제 되나요?", false, "2026-10-01T10:01:00"),
      ]);
    });
    renderPanels();
    expect(await screen.findByText("배송이 언제 되나요?")).toBeInTheDocument();
    expect(screen.queryByText(/campaignCode/)).not.toBeInTheDocument();
  });

  it("삭제된 메시지는 내용 대신 삭제 안내를 그 자리에 남긴다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path !== "/help/thread") return detail;
      return threadOf([
        message(1, "배송이 언제 되나요?", false, "2026-10-01T10:00:00"),
        {
          ...message(2, "삭제된 메시지입니다", true, "2026-10-01T10:01:00"),
          deleteTime: "2026-10-01T10:02:00",
        },
      ]);
    });
    renderPanels();
    expect(await screen.findByText("배송이 언제 되나요?")).toBeInTheDocument();
    expect(screen.getAllByText("삭제된 메시지입니다")).toHaveLength(1);
  });

  it("상세 정보를 문의 상세 API로 보여 준다", async () => {
    renderPanels();
    expect(await screen.findByText("haru@email.com")).toBeInTheDocument();
    expect(serverApiV3.get).toHaveBeenCalledWith("/help/inquiry/501", {
      params: { sourceType: "PURCHASER_QUESTION" },
    });
    expect(screen.getByText("010-1234-1234")).toBeInTheDocument();
    expect(screen.getByText("39,800원")).toBeInTheDocument();
    expect(screen.getByText("2026.10.01~2026.10.31")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /20261001-0001/ }),
    ).toBeInTheDocument();
    // 플랫폼 아이디·표시는 없고 닉네임만 보임(명세서 24 I26).
    expect(screen.getByText("gang33431")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "bigbird" })).toBeNull();
  });

  it("모바일 상세를 URL로 열고 목록으로 돌아갈 때 상태를 유지한다", async () => {
    const user = userEvent.setup();
    const router = renderPanels();
    await user.click(screen.getByRole("button", { name: "상세 정보" }));
    expect(router.state.location.search).toBe("?status=done&panel=detail");
    await user.click(screen.getByRole("button", { name: "상세 정보 닫기" }));
    expect(router.state.location.search).toBe("?status=done");
    await user.click(
      screen.getByRole("button", { name: "문의 목록으로 돌아가기" }),
    );
    expect(router.state.location.pathname).toBe(ROUTES.customerCenterBuyer);
    expect(router.state.location.search).toBe("?status=done");
  });

  it("대화 조회가 실패하면 안내를 보여 준다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path === "/help/thread") throw new Error("500");
      return detail;
    });
    renderPanels();
    await waitFor(() =>
      expect(
        screen.getByText("대화를 불러오지 못했습니다."),
      ).toBeInTheDocument(),
    );
  });

  it("다른 문의를 고르면 입력 중이던 글을 비워 다른 구매자에게 보내지 않는다", async () => {
    const user = userEvent.setup();
    const other: BuyerInquiryViewModel = {
      ...inquiry,
      key: "purchaser-502",
      inquiryIdx: 502,
      threadUserIdx: 78,
      writerName: "이다은",
    };

    function Harness() {
      const [current, setCurrent] = useState(inquiry);
      return (
        <>
          <button type="button" onClick={() => setCurrent(other)}>
            다음 문의
          </button>
          <BuyerInquiryPanels inquiry={current} />
        </>
      );
    }

    const router = createMemoryRouter(
      [{ path: ROUTES.customerCenterBuyerThread, element: <Harness /> }],
      { initialEntries: ["/customer-center/buyer/purchaser-501"] },
    );
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <RouterProvider router={router} />
      </SWRConfig>,
    );
    const box = await screen.findByRole("textbox");
    await waitFor(() => expect(box).toBeEnabled());
    await user.type(box, "김하루용 답장");
    expect(box).toHaveValue("김하루용 답장");

    await user.click(screen.getByRole("button", { name: "다음 문의" }));
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue(""));
  });

  it("상세 정보에 상품 썸네일·이름과 캠페인 배너·이름을 보여 준다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path === "/help/thread") return { result: true, data: [] };
      if (path.startsWith("/help/c-purchaser-questionInfo/"))
        return {
          result: true,
          list: {
            orderNumber: "20261001-0001",
            orderState: "배송중",
            newOrderState: "배송중",
            deliveryStatus: null,
            mainImageUrl: "https://img/product.jpg",
            shopCode: "S-9",
            campaignCode: "C-100",
            campaignServiceName: null,
            brandName: "빅버드",
            productName: "여섯별 스킨케어 세트",
          },
        };
      if (path === "/help/c-client-campaign")
        return {
          result: true,
          list: [
            {
              campaignIdx: 10,
              campaignCode: "C-100",
              brandName: "빅버드",
              productName: "스킨케어 캠페인",
              mainImageUrl: "https://img/banner.jpg",
              progressStartDate: "2026.10.01",
              progressEndDate: "2026.10.31",
            },
          ],
        };
      return detail;
    });
    renderPanels(77);
    const product = await screen.findByAltText("빅버드 여섯별 스킨케어 세트");
    expect(product).toHaveAttribute("src", "https://img/product.jpg");
    expect(screen.getByAltText("빅버드 스킨케어 캠페인")).toHaveAttribute(
      "src",
      "https://img/banner.jpg",
    );
    expect(
      screen.getAllByText("빅버드 스킨케어 캠페인").length,
    ).toBeGreaterThan(0);
    expect(serverApiV3.get).toHaveBeenCalledWith(
      "/help/c-purchaser-questionInfo/20261001-0001",
    );
  });

  it("상품·캠페인 이미지를 받지 못해도 상세 정보는 그대로 보인다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path === "/help/thread") return { result: true, data: [] };
      if (path === "/help/inquiry/501") return detail;
      throw new Error("500");
    });
    renderPanels(77);
    expect(await screen.findByText("haru@email.com")).toBeInTheDocument();
    expect(screen.getByText("39,800원")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("상품·캠페인 목록에서 못 찾으면 상세 응답의 대표 이미지와 이름으로 채운다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(async (path: string) => {
      if (path === "/help/thread") return { result: true, data: [] };
      if (path === "/help/inquiry/501") {
        return {
          ...detail,
          mainImageUrl: "https://cdn/shop.png",
          brandName: "빅버드",
          productName: "스킨케어 세트",
        };
      }
      throw new Error("500");
    });
    renderPanels(77);
    // 주문 섹션과 캠페인 섹션 모두 같은 이미지·이름으로 채워진다.
    expect(await screen.findAllByText("빅버드 스킨케어 세트")).toHaveLength(2);
    const images = screen.getAllByRole("img", {
      name: "빅버드 스킨케어 세트",
    });
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "https://cdn/shop.png");
  });
});
