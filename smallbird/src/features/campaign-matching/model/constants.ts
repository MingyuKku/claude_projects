/** "N개 보기" 선택지. 목록 API가 전체를 한 번에 줘서 화면에서 나눔. 기본은 맨 앞 값. */
export const PAGE_SIZE_OPTIONS = [10, 20, 30] as const;
export const DEFAULT_PAGE_SIZE = PAGE_SIZE_OPTIONS[0];

export const QUERY = {
  keyword: "q",
  status: "status",
  size: "size",
  /** TAB·MO 탭. `list`면 크리에이터 리스트, 없으면 제안 현황. */
  tab: "tab",
  /** 결제 화면에서 결제할 제안 번호(쉼표로 잇기). 있으면 목록 대신 결제 화면. */
  pay: "pay",
  /** 결제 화면 크리에이터 카드 쪽(2쪽부터). 새 탭·새로고침에도 같은 쪽이 열리게 주소에 둠. */
  payPage: "payPage",
  /** 결제를 시작한 화면. 값이 `chat`이면 결제를 마친 뒤 그 제안의 채팅으로 돌아감. */
  from: "from",
} as const;

export const PAYMENT_FROM_CHAT = "chat";

/** 결제 화면에서 한 쪽에 보이는 크리에이터 수(시안). */
export const PAYMENT_CARDS_PER_PAGE = 2;

/** 검색어 최대 글자 수. */
export const SEARCH_MAX_LENGTH = 50;

/** PC 표 로딩 뼈대의 칸 폭. */
export const TABLE_SKELETON_COLUMNS = [
  "w-4",
  "w-40",
  "w-6",
  "w-20",
  "w-14",
  "w-32",
  "w-20",
  "w-9",
  "w-16",
] as const;
