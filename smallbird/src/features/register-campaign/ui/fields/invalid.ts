// 필수 칸 오류 표시(문구 없이 `aria-invalid`로, 스펙 §3 필수값 검증). 입력창·선택 버튼의 빨간 테두리는 공용(`fieldInvalidBorderClassName`)이 그림.

/**
 * 토글 그룹은 항목마다가 아니라 그룹 전체를 빨간 테두리 하나로 감쌈(항목은 평소 모양). 레이아웃이 밀리지 않게 `ring`으로 그림.
 */
export const INVALID_GROUP_BORDER_CLASS_NAME =
  "transition-shadow aria-invalid:rounded-md aria-invalid:ring-1 aria-invalid:ring-destructive aria-invalid:ring-offset-4";

/** 여러 항목을 한 덩어리로 감싼 목록(약관 동의)이 오류일 때 덩어리 테두리. */
export const INVALID_LIST_BORDER_CLASS_NAME =
  "rounded-md ring-1 ring-destructive ring-offset-4";

/** 오류 테두리가 켜지고 꺼질 때 함께 쓰는 전환(켜질 때만 붙으면 꺼질 때 바로 사라짐). */
export const LIST_BORDER_TRANSITION_CLASS_NAME = "transition-shadow";

export function toInvalidProps(isInvalid: boolean | undefined) {
  return isInvalid ? ({ "aria-invalid": true } as const) : {};
}
