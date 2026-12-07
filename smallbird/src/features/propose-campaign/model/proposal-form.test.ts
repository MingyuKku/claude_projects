import {
  toProposalResultKey,
  isFeeVisible,
  parseAmount,
  parseFeeRate,
  splitGreeting,
  toProposalValues,
} from "./proposal-form";

const GROUP_BUY = {
  campaignIdx: 1,
  name: "공구",
  typeName: "공구형",
  isGroupBuy: true,
};
const BRAND = {
  campaignIdx: 2,
  name: "브랜드",
  typeName: "브랜드형",
  isGroupBuy: false,
};

it("숫자만 남기고 0은 빈 값으로 본다", () => {
  expect(parseAmount("250,000")).toBe(250_000);
  expect(parseAmount("0")).toBeNull();
  expect(parseAmount("a")).toBeNull();
  expect(parseFeeRate("20%")).toBe(20);
  expect(parseFeeRate("999")).toBe(100);
});

const TERMS = {
  feeRate: 20,
  startDate: "2027-01-05",
  guaranteeAmount: 100,
};

it("공구형은 수수료·시작일·개런티가 모두 있어야 보낸다", () => {
  const form = { campaign: GROUP_BUY, amount: 10, ...TERMS };
  expect(toProposalValues(form)).toEqual({
    campaignIdx: 1,
    amount: 10,
    groupBuyFeeRate: 20,
    groupBuyStartDate: "2027-01-05",
    guaranteeAmount: 100,
  });
  expect(toProposalValues({ ...form, feeRate: null })).toBeNull();
  expect(toProposalValues({ ...form, startDate: null })).toBeNull();
  expect(toProposalValues({ ...form, guaranteeAmount: null })).toBeNull();
});

it("브랜드형은 공구 조건을 보내지 않고, 캠페인이 없으면 보내지 않는다", () => {
  expect(toProposalValues({ campaign: BRAND, amount: 10, ...TERMS })).toEqual({
    campaignIdx: 2,
    amount: 10,
  });
  expect(toProposalValues({ campaign: null, amount: 10, ...TERMS })).toBeNull();
});

it("수수료 칸은 브랜드형을 골랐을 때만 숨긴다", () => {
  const form = {
    amount: null,
    feeRate: null,
    startDate: null,
    guaranteeAmount: null,
  };
  expect(isFeeVisible({ ...form, campaign: null })).toBe(true);
  expect(isFeeVisible({ ...form, campaign: BRAND })).toBe(false);
});

it("인사말에서 처음 나오는 닉네임만 나눈다", () => {
  expect(splitGreeting("안녕 하루 님 하루", "하루")).toEqual({
    before: "안녕 ",
    beforeManager: "",
    manager: "",
    after: " 님 하루",
  });
  expect(splitGreeting("안녕", "하루")).toBeNull();
});

it("닉네임 뒤 '담당자' 앞 낱말을 담당자 이름으로 나눈다", () => {
  expect(
    splitGreeting("안녕하세요, 하루 크리에이터님! 김빅 담당자 입니다.", "하루"),
  ).toEqual({
    before: "안녕하세요, ",
    beforeManager: " 크리에이터님! ",
    manager: "김빅",
    after: " 담당자 입니다.",
  });
});

describe("toProposalResultKey", () => {
  it("건너뛴 대상이 없으면 보냄, 전원이면 모두 건너뜀, 일부면 건너뛴 수를 알림", () => {
    expect(toProposalResultKey(0, 3)).toBe("result.sent");
    expect(toProposalResultKey(3, 3)).toBe("result.allSkipped");
    expect(toProposalResultKey(1, 3)).toBe("result.sentWithSkipped");
  });
});
