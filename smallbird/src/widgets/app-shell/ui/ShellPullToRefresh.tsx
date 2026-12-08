import { PullToRefresh } from "@/shared/components/pull-to-refresh";

import { usePullRefreshAction } from "../model/use-pull-refresh-action";

import type { ComponentProps } from "react";

type ShellPullToRefreshProps = Omit<
  ComponentProps<typeof PullToRefresh>,
  "onRefresh"
>;

function EnabledShellPullToRefresh(props: ShellPullToRefreshProps) {
  const refreshApp = usePullRefreshAction();
  return <PullToRefresh {...props} onRefresh={refreshApp} />;
}

// 꺼진 화면은 라우터·갱신 동작을 만들지 않음.
export function ShellPullToRefresh(props: ShellPullToRefreshProps) {
  if (!props.isEnabled) return null;
  return <EnabledShellPullToRefresh {...props} />;
}
