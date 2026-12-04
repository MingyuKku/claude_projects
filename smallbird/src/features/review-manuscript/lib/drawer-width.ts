/** PC 상세 드로어 폭(시안): 상세 810·메모 918, 원고 수정 에디터 719·에디터+메모 1018. */
export function detailDrawerWidth(isEditorOpen: boolean, isMemoOpen: boolean) {
  if (isEditorOpen) return isMemoOpen ? "w-254.5" : "w-179.75";
  return isMemoOpen ? "w-229.5" : "w-202.5";
}
