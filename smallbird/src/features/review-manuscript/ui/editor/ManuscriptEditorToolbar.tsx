import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Ellipsis,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  PaintBucket,
  RotateCcw,
  RotateCw,
  Underline,
} from "lucide-react";
import { useState } from "react";

import {
  ColorPopover,
  LinkPopover,
  RICH_TEXT_TOOLBAR_TOGGLE_CLASS_NAME,
} from "@/shared/components/rich-text-editor";
import { useTranslation } from "@/shared/i18n";
import { MAX_INDENT, useEditorState } from "@/shared/lib/rich-text";
import { Separator } from "@/shared/ui/separator";
import { Toggle, toggleVariants } from "@/shared/ui/toggle";

import { FontSelect } from "./FontSelect";
import { FontSizeSelect } from "./FontSizeSelect";
import { HeadingSelect } from "./HeadingSelect";
import { InsertMediaButton } from "./InsertMediaButton";
import {
  applyLink,
  changeIndent,
  selectState,
  setAlignment,
} from "./toolbar-state";

import type { Editor, TextAlignment } from "@/shared/lib/rich-text";
import type { ReactNode } from "react";

const ALIGN_ICONS: Record<TextAlignment, ReactNode> = {
  left: <AlignLeft />,
  center: <AlignCenter />,
  right: <AlignRight />,
  justify: <AlignJustify />,
};

interface ManuscriptEditorToolbarProps {
  editor: Editor;
  disabled?: boolean;
  /** "이미지·동영상 넣기"로 고른 파일. */
  onInsertMedia: (files: File[]) => void;
}

/**
 * 원고 수정 에디터 툴바. 한 줄에 글꼴·글자 크기 | 굵게·밑줄·기울임·글자색·형광펜 | 되돌리기·다시 하기·더 보기(좁으면
 * 글꼴·글자 크기 | 더 보기). 나머지 명세 기능(REQ-14-0111: 제목 스타일·정렬·들여쓰기·목록·이미지·동영상·링크)은 더 보기를
 * 누르면 펼쳐지는 둘째 줄.
 * 명세에 없는 취소선·체크리스트·인용·구분선 버튼은 두지 않지만, 원고에 있는 그 서식은 그대로 보이고 저장됨.
 */
export function ManuscriptEditorToolbar({
  editor,
  disabled,
  onInsertMedia,
}: ManuscriptEditorToolbarProps) {
  const { t } = useTranslation("features/review-manuscript");
  const state = useEditorState({ editor, selector: selectState });
  // "더 보기"를 누르면 툴바 아래에 둘째 줄을 펼침.
  const [isExpanded, setIsExpanded] = useState(false);
  const run = (command: (chain: ReturnType<Editor["chain"]>) => unknown) => {
    command(editor.chain().focus());
  };
  const toggle = (
    key: keyof typeof state.marks,
    icon: ReactNode,
    onToggle: () => void,
  ) => (
    <Toggle
      size="sm"
      className={RICH_TEXT_TOOLBAR_TOGGLE_CLASS_NAME}
      aria-label={t(`editor.tool.${key}`)}
      pressed={state.marks[key]}
      disabled={disabled}
      onPressedChange={onToggle}
    >
      {icon}
    </Toggle>
  );
  // 누르면 바로 실행되는 버튼이라 토글(aria-pressed)이 아닌 일반 버튼. 크기·모양은 토글과 같음.
  const action = (
    label: string,
    icon: ReactNode,
    onClick: () => void,
    isDisabled = false,
  ) => (
    <button
      type="button"
      className={toggleVariants({ size: "sm" })}
      aria-label={label}
      disabled={disabled || isDisabled}
      onClick={onClick}
    >
      {icon}
    </button>
  );
  const divider = (
    <Separator
      orientation="vertical"
      className="data-[orientation=vertical]:h-9"
    />
  );

  const formatGroup = (
    <div className="flex items-center">
      {toggle("bold", <Bold />, () => run((c) => c.toggleBold().run()))}
      {toggle("underline", <Underline />, () =>
        run((c) => c.toggleUnderline().run()),
      )}
      {toggle("italic", <Italic />, () => run((c) => c.toggleItalic().run()))}
      <ColorPopover
        icon={<PaintBucket />}
        value={state.color}
        label={t("editor.tool.color")}
        resetLabel={t("editor.tool.colorReset")}
        colorLabel={(color) => t("editor.tool.colorOption", { color })}
        disabled={disabled}
        onSelectColor={(color) => run((c) => c.setColor(color).run())}
        onResetColor={() => run((c) => c.unsetColor().run())}
      />
      <ColorPopover
        icon={<Highlighter />}
        value={state.highlight}
        label={t("editor.tool.highlight")}
        resetLabel={t("editor.tool.highlightReset")}
        colorLabel={(color) => t("editor.tool.colorOption", { color })}
        disabled={disabled}
        onSelectColor={(color) => run((c) => c.setBackgroundColor(color).run())}
        onResetColor={() => run((c) => c.unsetBackgroundColor().run())}
      />
    </div>
  );
  const historyGroup = (
    <div className="flex items-center">
      {action(
        t("editor.tool.undo"),
        <RotateCcw />,
        () => run((c) => c.undo().run()),
        !state.canUndo,
      )}
      {action(
        t("editor.tool.redo"),
        <RotateCw />,
        () => run((c) => c.redo().run()),
        !state.canRedo,
      )}
    </div>
  );

  const alignGroup = (
    <div className="flex items-center">
      {(Object.keys(ALIGN_ICONS) as TextAlignment[]).map((align) => (
        <Toggle
          key={align}
          size="sm"
          className={RICH_TEXT_TOOLBAR_TOGGLE_CLASS_NAME}
          aria-label={t(`editor.tool.align.${align}`)}
          pressed={state.align === align}
          disabled={disabled}
          onPressedChange={() => setAlignment(editor, align)}
        >
          {ALIGN_ICONS[align]}
        </Toggle>
      ))}
    </div>
  );
  const indentGroup = (
    <div className="flex items-center">
      {action(
        t("editor.tool.outdent"),
        <IndentDecrease />,
        () => changeIndent(editor, -1),
        !state.canIndent || state.indent === 0,
      )}
      {action(
        t("editor.tool.indent"),
        <IndentIncrease />,
        () => changeIndent(editor, 1),
        !state.canIndent || state.indent >= MAX_INDENT,
      )}
    </div>
  );
  const insertGroup = (
    <div className="flex items-center gap-3">
      <div className="flex items-center">
        {toggle("bulletList", <List />, () =>
          run((c) => c.toggleBulletList().run()),
        )}
        {toggle("orderedList", <ListOrdered />, () =>
          run((c) => c.toggleOrderedList().run()),
        )}
      </div>
      {divider}
      <div className="flex items-center">
        <InsertMediaButton disabled={disabled} onPick={onInsertMedia} />
        <LinkPopover
          value={state.href}
          label={t("editor.tool.link")}
          placeholder={t("editor.tool.linkPlaceholder")}
          submitLabel={t("editor.tool.linkSubmit")}
          disabled={disabled}
          onSubmitLink={(input) => applyLink(editor, input)}
        />
      </div>
    </div>
  );
  const wideDivider = <div className="hidden @xl:contents">{divider}</div>;

  // 툴바 폭 기준(@container): 넓으면 시안 한 줄, 좁으면(MO 등) 글꼴·글자 크기·더 보기만 두고 나머지는 둘째 줄.
  return (
    <div
      role="toolbar"
      aria-label={t("editor.tool.label")}
      className="@container flex flex-col gap-3 border-b px-4 py-3"
    >
      <div className="flex items-center gap-3">
        <FontSelect editor={editor} value={state.font} disabled={disabled} />
        <FontSizeSelect
          editor={editor}
          value={state.fontSize}
          disabled={disabled}
        />
        {divider}
        <div className="hidden items-center gap-3 @xl:flex">
          {formatGroup}
          {divider}
          {historyGroup}
        </div>
        <Toggle
          size="sm"
          className={RICH_TEXT_TOOLBAR_TOGGLE_CLASS_NAME}
          aria-label={t("editor.tool.more")}
          aria-expanded={isExpanded}
          pressed={isExpanded}
          disabled={disabled}
          onPressedChange={setIsExpanded}
        >
          <Ellipsis />
        </Toggle>
      </div>
      {isExpanded && (
        <div className="flex flex-col gap-2 @xl:flex-row @xl:items-center @xl:gap-3">
          <div className="flex items-center gap-3 @xl:hidden">
            {formatGroup}
            {divider}
            {historyGroup}
          </div>
          <HeadingSelect
            editor={editor}
            value={state.heading}
            disabled={disabled}
            className="@xl:w-28"
          />
          {wideDivider}
          <div className="flex items-center gap-3">
            {alignGroup}
            {divider}
            {indentGroup}
          </div>
          {wideDivider}
          {insertGroup}
        </div>
      )}
    </div>
  );
}
