import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Extension } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";

import { toPaletteColor } from "./palette";
import { docToPlainText, plainTextLength } from "./plain-text";

import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";

const limitKey = new PluginKey("plainTextLimit");

// 붙여 넣은 글자색은 팔레트에 있는 색만 남김(rgb() · 소문자는 팔레트 hex로 맞춤). 툴바도 팔레트 색만 고름.
const PaletteColor = Color.extend({
  addGlobalAttributes() {
    return (this.parent?.() ?? []).map((global) => {
      const color = global.attributes.color;
      if (!color) return global;
      return {
        ...global,
        attributes: {
          ...global.attributes,
          color: {
            ...color,
            parseHTML: (element: HTMLElement) =>
              toPaletteColor(color.parseHTML?.(element)),
          },
        },
      };
    });
  },
});

/** 프로그램이 값을 넣는 트랜잭션(불러오기 · AI 결과)은 글자 수 제한을 건너뜀. 옛 데이터가 한도를 넘어도 그대로 보임. */
export function bypassPlainTextLimit(tr: Transaction) {
  tr.setMeta(limitKey, true);
}

function countPlainText(node: ProseMirrorNode) {
  return plainTextLength(docToPlainText(node.toJSON()));
}

// 서버가 세는 기준(기존 글자 필드, 줄바꿈 제외)으로 한도를 지킴. tiptap CharacterCount와 같은 방식이지만
// 그 확장은 문서 글자만 세서 목록 기호 · 링크 주소가 붙는 실제 저장 글자보다 적게 셈.
const PlainTextLimit = Extension.create<{ limit: number }>({
  name: "plainTextLimit",
  addOptions() {
    return { limit: 0 };
  },
  addProseMirrorPlugins() {
    const { limit } = this.options;
    if (!limit) return [];
    return [
      new Plugin({
        key: limitKey,
        filterTransaction: (tr, state) => {
          if (!tr.docChanged || tr.getMeta(limitKey)) return true;
          const next = countPlainText(tr.doc);
          if (next <= limit) return true;
          const previous = countPlainText(state.doc);
          // 이미 넘은 상태(옛 데이터)에서는 줄이는 편집만 허용.
          if (previous > limit) return next <= previous;
          if (!tr.getMeta("paste")) return false;
          // 붙여 넣은 글이 넘치면 커서 앞에서 넘친 만큼 잘라 냄.
          const head = tr.selection.$head.pos;
          tr.deleteRange(Math.max(0, head - (next - limit)), head);
          return countPlainText(tr.doc) <= limit;
        },
      }),
    ];
  },
});

const HTTP_URL = /^https?:\/\//i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/** 링크 주소는 http · https만(서버 HTML 허용 목록과 같음). 주소에 스킴이 없으면 https를 붙임. */
export function normalizeLinkHref(input: string) {
  const value = input.trim();
  if (!value) return null;
  const href = HAS_SCHEME.test(value) ? value : `https://${value}`;
  return HTTP_URL.test(href) ? href : null;
}

/** 링크 확장 `isAllowedUri`: http · https만(스킴 없는 주소는 defaultProtocol로 봄). 읽어 온 HTML의 다른 주소는 링크를 풀고 글자만 남김. */
export function isHttpLinkUri(
  url: string,
  context: { defaultValidate: (url: string) => boolean },
) {
  return (
    context.defaultValidate(url) &&
    (!HAS_SCHEME.test(url) || HTTP_URL.test(url))
  );
}

interface RichTextExtensionOptions {
  placeholder?: string;
  /** 서식을 뺀 글자 기준 최대 글자 수(줄바꿈 제외). */
  maxLength?: number;
}

// 시안 툴바에 있는 서식(굵게 · 글자색 · 링크 · 글머리 · 번호 · 체크리스트)만 켬. 나머지는 붙여 넣어도 지워짐.
export function createRichTextExtensions({
  placeholder,
  maxLength,
}: RichTextExtensionOptions) {
  return [
    StarterKit.configure({
      blockquote: false,
      code: false,
      codeBlock: false,
      heading: false,
      horizontalRule: false,
      italic: false,
      strike: false,
      underline: false,
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        isAllowedUri: isHttpLinkUri,
      },
    }),
    TextStyle,
    PaletteColor,
    TaskList,
    TaskItem,
    Placeholder.configure({ placeholder }),
    PlainTextLimit.configure({ limit: maxLength ?? 0 }),
  ];
}
