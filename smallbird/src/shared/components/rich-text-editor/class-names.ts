// 목록 기호 · 링크 · 체크리스트는 tiptap이 그리는 요소라 컨테이너에서 하위 선택자로 꾸밈. 편집기와 읽기 전용 보기가 같이 씀.
// 편집 중인 체크리스트 항목(li)에는 data-type이 없어(저장 HTML에만 붙음) 목록(ul)의 자식으로 고름.
export const RICH_TEXT_CONTENT_CLASS_NAME = [
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ol,&_ul]:pl-6",
  "[&_a]:text-primary [&_a]:underline",
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0",
  "[&_ul[data-type=taskList]>li]:flex [&_ul[data-type=taskList]>li]:gap-2 [&_ul[data-type=taskList]>li>div]:flex-1",
  "[&_input[type=checkbox]]:size-4 [&_input[type=checkbox]]:accent-primary [&_ul[data-type=taskList]>li>label]:flex [&_ul[data-type=taskList]>li>label]:h-lh [&_ul[data-type=taskList]>li>label]:items-center",
].join(" ");

// 툴바 눌림 상태는 시안대로 회색 배경. 공용 Toggle 선택 상태(바깥 파란 링)는 붙어 있는 옆 버튼에 가려 잘려 보여서 덮음.
export const RICH_TEXT_TOOLBAR_TOGGLE_CLASS_NAME =
  "data-[state=on]:bg-muted data-[state=on]:ring-0 data-[state=on]:ring-offset-0";
