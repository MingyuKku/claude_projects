import { Component } from "react";

import type { ReactNode } from "react";

interface ErrorCatchProps {
  /** 이 바운더리가 맡을 오류인지. 아니면 바깥 바운더리로 다시 던짐. */
  isCatchable: (error: unknown) => boolean;
  fallback: ReactNode;
  /** 맡은 오류를 받았을 때 한 번 부름. 캐시된 오류처럼 새 요청 없이 던져진 경우의 알림용. */
  onCatch?: (error: unknown) => void;
  children: ReactNode;
}

interface ErrorCatchState {
  hasError: boolean;
  error: unknown;
}

// 자식이 렌더 중 던진 오류 중 `isCatchable`인 것만 `fallback`으로 받는 지역 바운더리. 바운더리는 클래스로만 만들 수 있음.
// 다른 화면으로 옮겨도 오류 상태가 남으므로 쓰는 쪽이 `key`를 바꿔 초기화해야 함.
export class ErrorCatch extends Component<ErrorCatchProps, ErrorCatchState> {
  override state: ErrorCatchState = { hasError: false, error: null };

  static getDerivedStateFromError(error: unknown): ErrorCatchState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: unknown) {
    if (this.props.isCatchable(error)) this.props.onCatch?.(error);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.isCatchable(this.state.error)) return this.props.fallback;
    throw this.state.error;
  }
}
