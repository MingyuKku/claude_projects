import { use } from "react";
import { Link, useNavigation, useResolvedPath } from "react-router";

import { buildLoginHref } from "@/entities/session";
import { IS_GUEST_CREATOR_SEARCH_ENABLED } from "@/features/creator-access";
import { ROUTES } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

import { NavigationContext } from "../model/navigation-context";

import type { MenuPermissions } from "@/entities/session";
import type { ComponentProps } from "react";

// 구독은 역할, 크리에이터 검색·관리·빅버드 머니·구매자 문의·크리에이터 문의는 세션의 메뉴 권한(`GET /v3/sec`)에 따라 아래에서 따로 판단함.
const ENABLED_HREFS = new Set<string>([
  ROUTES.main,
  ROUTES.switchAccount,
  ROUTES.mypageAccount,
  ROUTES.customerCenterBigbird,
]);
// 이 메뉴는 Sub ID가 해당 권한을 받아야 활성. 비로그인은 로그인 안내가 따로 있어 활성으로 둠.
const PERMISSION_BY_HREF: Record<string, keyof MenuPermissions> = {
  [ROUTES.campaign]: "campaign",
  [ROUTES.creatorSearch]: "creatorMatching",
  [ROUTES.creatorManage]: "creatorMatching",
  [ROUTES.creatorChat]: "creatorMatching",
  [ROUTES.mypageMoney]: "bigbirdMoney",
  [ROUTES.customerCenterBuyer]: "purchaserQuestion",
  [ROUTES.customerCenterCreator]: "creatorQuestion",
};
// 비로그인이 누르면 로그인으로 보내는 메뉴. 구독은 비로그인도 상품을 볼 수 있어 빠짐(마이페이지 QA 2026-11-16).
const LOGIN_REQUIRED_HREFS = new Set<string>([
  ROUTES.campaign,
  ROUTES.customerCenterBigbird,
  ROUTES.customerCenterBuyer,
  ROUTES.customerCenterCreator,
  ...(IS_GUEST_CREATOR_SEARCH_ENABLED ? [] : [ROUTES.creatorSearch]),
  ROUTES.creatorManage,
  ROUTES.creatorChat,
  ROUTES.mypageAccount,
  ROUTES.mypageMoney,
]);

interface ShellLinkProps extends ComponentProps<"a"> {
  href: string;
  navId?: string;
}

export function ShellLink({
  href,
  navId,
  children,
  className,
  onClick,
  ...props
}: ShellLinkProps) {
  const { t } = useTranslation("widgets/app-shell");
  const navigation = useNavigation();
  const { canAccessSubscribe, permissions, isAuthenticated } =
    use(NavigationContext);

  const permissionKey = PERMISSION_BY_HREF[href];
  const isSubscribe = href === ROUTES.mypageSubscribe;
  const isPermissionAvailable =
    permissionKey !== undefined &&
    (!isAuthenticated || (permissions?.[permissionKey] ?? false));
  const isSubscribeAvailable =
    isSubscribe && (!isAuthenticated || canAccessSubscribe);
  const isEnabledLink =
    ENABLED_HREFS.has(href) || isPermissionAvailable || isSubscribeAvailable;
  const isLoginRequired = LOGIN_REQUIRED_HREFS.has(href) && !isAuthenticated;
  const to = isLoginRequired ? buildLoginHref(href) : href;
  // 이 링크의 목적지로 옮기는 중(세션 확인 등). 메뉴가 아이콘 자리에 스피너를 보여 줌(SidebarNavItem).
  // 쿼리·해시가 붙은 href도 맞도록 경로 부분만 비교함.
  const targetPathname = useResolvedPath(to).pathname;
  const isPending = navigation.location?.pathname === targetPathname;
  // 권한·역할로 막힌 메뉴는 "준비 중" 툴팁을 달지 않음.
  const isGatedLink = permissionKey !== undefined || isSubscribe;

  if (!isEnabledLink) {
    return (
      <span
        {...props}
        data-nav-id={navId}
        role="link"
        aria-disabled="true"
        title={isGatedLink ? undefined : t("comingSoon")}
        className={cn(className, "cursor-not-allowed")}
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      {...props}
      data-nav-id={navId}
      className={className}
      to={to}
      onClick={onClick}
      data-pending={isPending || undefined}
      aria-busy={isPending || undefined}
    >
      {children}
    </Link>
  );
}
