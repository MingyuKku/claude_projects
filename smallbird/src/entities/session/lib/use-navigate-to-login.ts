import { useLocation, useNavigate } from "react-router";

import { buildLoginHref } from "./login-redirect";

/** 로그인 화면으로 보냄. 로그인 뒤 `target`(기본은 지금 화면)으로 돌아옴. */
export function useNavigateToLogin() {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  return function navigateToLogin(target = `${pathname}${search}${hash}`) {
    void navigate(buildLoginHref(target));
  };
}
