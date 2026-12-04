import { TaskItem, TaskList } from "@tiptap/extension-list";
import {
  BackgroundColor,
  Color,
  FontFamily,
  FontSize,
  TextStyle,
} from "@tiptap/extension-text-style";
import { Extension, mergeAttributes, Node } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";

import { isHttpLinkUri } from "./extensions";

// element-tiptap 1(광고주 v2·인플루언서 앱 편집기)이 만든 HTML을 같은 모양으로 읽고 쓰는 확장 묶음.
// 모양은 element-tiptap 1.27 코드에서 확인함.

/** 문단 속성(정렬·들여쓰기·줄 간격)을 받는 노드. */
const BLOCK_TYPES = [
  "paragraph",
  "heading",
  "blockquote",
  "listItem",
  "taskItem",
];
const ALIGNMENTS = ["left", "center", "right", "justify"] as const;
export type TextAlignment = (typeof ALIGNMENTS)[number];

/**
 * 정렬 `text-align`(왼쪽은 안 씀), 들여쓰기 `data-indent`, 줄 간격 `line-height`.
 * element-tiptap은 줄 간격을 화면 값×1.7로 저장해서, 읽은 값을 바꾸지 않고 그대로 되돌려 씀(버튼은 없음).
 */
const BlockAttributes = Extension.create({
  name: "elementBlockAttributes",
  addGlobalAttributes() {
    return [
      {
        types: BLOCK_TYPES,
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => {
              const value =
                element.getAttribute("data-text-align") ||
                element.style.textAlign;
              return ALIGNMENTS.some((align) => align === value) &&
                value !== "left"
                ? value
                : null;
            },
            renderHTML: (attributes) =>
              attributes.textAlign
                ? { style: `text-align: ${String(attributes.textAlign)};` }
                : {},
          },
          lineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) =>
              attributes.lineHeight
                ? { style: `line-height: ${String(attributes.lineHeight)};` }
                : {},
          },
          indent: {
            default: 0,
            parseHTML: (element) =>
              Number.parseInt(element.getAttribute("data-indent") ?? "", 10) ||
              0,
            renderHTML: (attributes) =>
              Number(attributes.indent) > 0
                ? { "data-indent": String(attributes.indent) }
                : {},
          },
        },
      },
    ];
  },
});

/** 들여쓰기 한 칸 최대(element-tiptap Indent 기본값). */
export const MAX_INDENT = 7;

/** 본문 이미지(element-tiptap Image). 속성을 그대로 보존함. */
const ManuscriptImage = Node.create({
  name: "image",
  inline: true,
  group: "inline",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    const keep = (name: string) => ({
      default: null,
      parseHTML: (element: HTMLElement) => element.getAttribute(name),
      renderHTML: (attributes: Record<string, unknown>) =>
        attributes[name] == null ? {} : { [name]: attributes[name] },
    });
    return {
      src: keep("src"),
      alt: keep("alt"),
      title: keep("title"),
      width: keep("width"),
      height: keep("height"),
      "data-display": keep("data-display"),
      /** 화면에서만 쓰는 짝 표시(서버 파일 등). HTML에는 쓰지 않음. */
      localKey: { default: null, rendered: false },
    };
  },
  parseHTML() {
    return [{ tag: "img[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", HTMLAttributes];
  },
});

/** 체크리스트를 element-tiptap 모양(`ul[data-type=todo_list]`·`li[data-type=todo_item][data-done]`)으로. */
const TodoList = TaskList.extend({
  parseHTML() {
    return [{ tag: 'ul[data-type="todo_list"]', priority: 51 }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "ul",
      mergeAttributes(HTMLAttributes, { "data-type": "todo_list" }),
      0,
    ];
  },
});

const TodoItem = TaskItem.extend({
  addAttributes() {
    return {
      checked: {
        default: false,
        parseHTML: (element) => element.getAttribute("data-done") === "true",
        renderHTML: (attributes) => ({
          "data-done": attributes.checked ? "true" : "false",
        }),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'li[data-type="todo_item"]', priority: 51 }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "li",
      mergeAttributes(HTMLAttributes, { "data-type": "todo_item" }),
      ["span", { class: "todo-checkbox", contenteditable: "false" }],
      ["div", { class: "todo-content" }, 0],
    ];
  },
}).configure({ nested: false });

/** element-tiptap 1 HTML 호환 확장. 툴바 버튼은 쓰는 쪽이 고름. */
export function createElementTiptapExtensions() {
  return [
    StarterKit.configure({
      code: false,
      codeBlock: false,
      // 목록·인용으로 끝나는 문서 끝에 빈 문단을 붙이지 않음(읽은 HTML을 그대로 되돌려 쓰게).
      trailingNode: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      // 링크는 http · https만(사용자 2026-12-03, 공통 서식 편집기와 같음).
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        isAllowedUri: isHttpLinkUri,
      },
    }),
    TextStyle,
    Color,
    BackgroundColor,
    FontFamily,
    FontSize,
    BlockAttributes,
    ManuscriptImage,
    TodoList,
    TodoItem,
  ];
}
