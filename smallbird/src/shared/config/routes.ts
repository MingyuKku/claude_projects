// 라우트 경로의 단일 출처. features/widgets가 app 레이어를 임포트하지 않고
// 링크를 만들 수 있도록 shared에 둠.
// 일부 경로는 이 앱 밖에서도 쓰임. OAuth 리다이렉트 URI는 각 제공자 콘솔에
// 등록되어 있고, 비밀번호 재설정 링크와 KMC 복귀 URL은 백엔드/벤더가 만듦.
// 이 경로를 바꾸면 상대편도 함께 바꿔야 함.
export const ROUTES = {
  home: "/",
  introduction: "/introduction",
  login: "/login",
  main: "/",
  switchAccount: "/a/change",
  customerCenterBigbird: "/customer-center/bigbird",
  customerCenterBigbirdNew: "/customer-center/bigbird/new",
  // 목록과 대화는 같은 화면이라 한 라우트(선택 세그먼트)로 둠.
  customerCenterBigbirdThread: "/customer-center/bigbird/:threadIdx?",
  customerCenterBuyer: "/customer-center/buyer",
  // 구매자 문의도 목록과 대화가 한 화면. `inquiryKey`는 출처를 담은 임시 키.
  customerCenterBuyerThread: "/customer-center/buyer/:inquiryKey?",
  // 크리에이터 문의는 구매자 문의와 같은 화면(크리에이터 문의·캠페인 Q&A).
  customerCenterCreator: "/customer-center/creator",
  customerCenterCreatorThread: "/customer-center/creator/:inquiryKey?",
  // 캠페인 현황과 개설. 개설은 서비스·상품만 고르는 화면이고 등록(마법사)과는 다름.
  campaign: "/campaign",
  campaignCreate: "/campaign/new",
  // 등록 마법사. 새 캠페인은 `?type=pick|recruit`(데모 `&demo=true`)로 들어와 만든 뒤 작성 경로로 바꿈.
  campaignRegister: "/campaign/register",
  campaignRegisterEdit: "/campaign/register/:campaignIdx",
  // 등록 내역(기본 정보). 결제 뒤 승인 상태를 봄.
  campaignDetail: "/campaign/:campaignIdx",
  // 캠페인 진행(승인 뒤). 단계가 없으면 기본정보.
  campaignProgress: "/campaign/:campaignIdx/progress/:step?",
  campaignGuidePreview: "/campaign/:campaignIdx/progress/guide/preview",
  mypageSubscribe: "/mypage/subscribe",
  mypageMoney: "/mypage/money",
  mypageAccount: "/mypage/account",
  // 이니시스 결제창의 `closeUrl`. 결제 서버에 경로로 보내 결제창 안에서 열리고, 결제창을 닫기만 함.
  inicisClose: "/inicis/close",
  legacyMain: "/main",
  creatorSearch: "/creators/search",
  creatorManage: "/creators/manage",
  creatorChat: "/creators/chat",
  creatorChatRoom: "/creators/chat/:proposalIdx?",
  find: "/find",
  findEmailSent: "/find/email-sent",
  join: "/join",
  welcome: "/welcome",
  changePassword: "/changePw",
  snsLink: "/sns-link",
  cert: "/cert",
  certSuccess: "/cert/success",
  expired: "/expired",
  terms: "/terms",
  authKakao: "/auth/kakao",
  authNaver: "/auth/naver",
  authGoogle: "/auth/google",
  authApple: "/auth/apple",
  // 개발 서버 전용 화면 (공통 컴포넌트 미리보기)
  uiPreview: "/dev/ui",
} as const;
