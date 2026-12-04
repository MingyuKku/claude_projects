import { useLocation, useNavigate } from "react-router";

import { readLoginRedirect } from "./login-redirect";

/** 로그인 직후 로그인 화면이 실어 온 원래 화면으로, 없으면 홈으로 보냄. 권한과 관계없이 같음(SUB도 홈). */
export function useNavigateToLanding() {
  const navigate = useNavigate();
  const { search } = useLocation();

  return function navigateToLanding() {
    void navigate(readLoginRedirect(search));
  };
}
