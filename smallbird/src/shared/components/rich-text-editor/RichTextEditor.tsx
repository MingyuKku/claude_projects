import { Bold, List, ListChecks, ListOrdered } from "lucide-react";
import { isEqual } from "radash";
import { useEffect, useMemo } from "react";

import { TextCounter } from "@/shared/components/text-field";
import {
  bypassPlainTextLimit,
  createRichTextExtensions,
  docToPlainText,
  EditorContent,
  normalizeLinkHref,
  normalizeRichTextDoc,
  plainTextLength,
  useEditor,
  useEditorState,
} from "@/shared/lib/rich-text";
import { cn } from "@/shared/lib/utils";
import { Separator } from "@/shared/ui/separator";
import { Toggle } from "@/shared/ui/toggle";

import { ColorPopover } from "./ColorPopover";
import { LinkPopover } from "./LinkPopover";

import type { Editor, RichTextDoc } from "@/shared/lib/rich-text";
import type { ComponentProps, ReactNode } from "react";

export interface RichTextEditorLabels {
  toolbar: string;
  bold: string;
  color: string;
  colorReset: string;
  colorOption: (color: string) => string;
  link: string;
  linkPlaceholder: string;
  linkSubmit: string;
  bulletList: string;
  orderedList: string;
  taskList: string;
}

interface RichTextEditorProps {
  value: RichTextDoc | null;
  /** 글자가 없으면 null로 줌. */
  onChangeValue: (doc: RichTextDoc | null) => void;
  /** 서식을 뺀 글자 기준 최대 글자 수(줄바꿈 제외). */
  maxLength: number;
  labels: RichTextEditorLabels;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

// 시안 툴바의 눌림 상태는 회색 배경이라, 흰 배경 + 파란 링인 공용 Toggle 선택 상태를 덮음.
const toolbarToggleClassName =
  "data-[state=on]:bg-muted data-[state=on]:ring-0 data-[state=on]:ring-offset-0";

// 목록 기호 · 링크 · 빈 문서 안내 문구는 tiptap이 그리는 요소라 컨테이너에서 하위 선택자로 꾸밈.
// 편집 중인 체크리스트 항목(li)에는 data-type이 없어(저장 HTML에만 붙음) 목록(ul)의 자식으로 고름.
const contentClassName = cn(
  "min-h-full ds-text-base-6-normal text-foreground outline-none",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ol,&_ul]:pl-6",
  "[&_a]:text-primary [&_a]:underline",
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0",
  "[&_ul[data-type=taskList]>li]:flex [&_ul[data-type=taskList]>li]:gap-2 [&_ul[data-type=taskList]>li>div]:flex-1",
  "[&_input[type=checkbox]]:size-4 [&_input[type=checkbox]]:accent-primary [&_ul[data-type=taskList]>li>label]:flex [&_ul[data-type=taskList]>li>label]:h-lh [&_ul[data-type=taskList]>li>label]:items-center",
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
);

function selectToolbarState({ editor }: { editor: Editor }) {
  return {
    isBold: editor.isActive("bold"),
    isBulletList: editor.isActive("bulletList"),
    isOrderedList: editor.isActive("orderedList"),
    isTaskList: editor.isActive("taskList"),
    color:
      (editor.getAttributes("textStyle").color as string | undefined) ?? null,
    href: (editor.getAttributes("link").href as string | undefined) ?? null,
    length: plainTextLength(docToPlainText(editor.getJSON())),
  };
}

export function RichTextEditor({
  value,
  onChangeValue,
  maxLength,
  labels,
  placeholder,
  disabled = false,
  id,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: RichTextEditorProps) {
  const extensions = useMemo(
    () => createRichTextExtensions({ placeholder, maxLength }),
    [placeholder, maxLength],
  );
  const editor = useEditor(
    {
      extensions,
      content: value,
      editable: !disabled,
      editorProps: {
        attributes: {
          ...(id ? { id } : {}),
          role: "textbox",
          "aria-multiline": "true",
          ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
          ...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {}),
          ...(ariaInvalid ? { "aria-invalid": "true" } : {}),
          class: contentClassName,
        },
      },
      onUpdate: ({ editor: current }) =>
        onChangeValue(normalizeRichTextDoc(current.getJSON())),
    },
    [extensions],
  );
  const toolbar = useEditorState({ editor, selector: selectToolbarState });

  // 불러오기 · AI 결과처럼 밖에서 값이 바뀌면 에디터에 다시 넣음. 입력으로 바뀐 값은 같아서 건너뜀.
  useEffect(() => {
    if (!editor || isEqual(normalizeRichTextDoc(editor.getJSON()), value)) {
      return;
    }
    editor
      .chain()
      .command(({ tr }) => {
        bypassPlainTextLimit(tr);
        return true;
      })
      .setContent(value ?? "", { emitUpdate: false })
      .run();
  }, [editor, value]);

  // setEditable은 기본으로 update를 보내 값이 바뀐 것처럼 저장 대상이 되므로 알리지 않음.
  useEffect(() => {
    if (!editor || editor.isEditable === !disabled) return;
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  function handleSubmitLink(input: string) {
    if (!editor) return false;
    if (!input.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return true;
    }
    const href = normalizeLinkHref(input);
    if (!href) return false;
    if (editor.state.selection.empty && !editor.isActive("link")) {
      return editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href } }],
        })
        .run();
    }
    return editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href })
      .run();
  }

  return (
    <div
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-lg border border-input bg-background transition-shadow",
        // 입력칸과 같은 링. 툴바 버튼은 자기 링이 있어 본문(textbox)이 포커스될 때만 박스에 그림.
        "has-[[role=textbox]:focus-visible]:ring-2 has-[[role=textbox]:focus-visible]:ring-primary has-[[role=textbox]:focus-visible]:ring-offset-2 has-[[role=textbox][aria-invalid=true]:focus-visible]:ring-destructive",
        disabled && "cursor-not-allowed",
      )}
    >
      <div
        role="toolbar"
        aria-label={labels.toolbar}
        className="flex items-center gap-2 border-b border-input px-4 py-3 tablet:gap-3"
      >
        <ToolbarGroup>
          <ToolbarToggle
            label={labels.bold}
            pressed={toolbar?.isBold ?? false}
            disabled={disabled}
            onPressedChange={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold />
          </ToolbarToggle>
          <ColorPopover
            value={toolbar?.color ?? null}
            label={labels.color}
            resetLabel={labels.colorReset}
            colorLabel={labels.colorOption}
            disabled={disabled}
            onSelectColor={(color) =>
              editor?.chain().focus().setColor(color).run()
            }
            onResetColor={() => editor?.chain().focus().unsetColor().run()}
          />
          <LinkPopover
            value={toolbar?.href ?? null}
            label={labels.link}
            placeholder={labels.linkPlaceholder}
            submitLabel={labels.linkSubmit}
            disabled={disabled}
            onSubmitLink={handleSubmitLink}
          />
        </ToolbarGroup>
        <Separator
          orientation="vertical"
          className="data-[orientation=vertical]:h-9"
        />
        <ToolbarGroup>
          <ToolbarToggle
            label={labels.bulletList}
            pressed={toolbar?.isBulletList ?? false}
            disabled={disabled}
            onPressedChange={() =>
              editor?.chain().focus().toggleBulletList().run()
            }
          >
            <List />
          </ToolbarToggle>
          <ToolbarToggle
            label={labels.orderedList}
            pressed={toolbar?.isOrderedList ?? false}
            disabled={disabled}
            onPressedChange={() =>
              editor?.chain().focus().toggleOrderedList().run()
            }
          >
            <ListOrdered />
          </ToolbarToggle>
          <ToolbarToggle
            label={labels.taskList}
            pressed={toolbar?.isTaskList ?? false}
            disabled={disabled}
            onPressedChange={() =>
              editor?.chain().focus().toggleTaskList().run()
            }
          >
            <ListChecks />
          </ToolbarToggle>
        </ToolbarGroup>
      </div>
      <div className="h-48.25 scrollbar-slim overflow-y-auto px-4 pt-3 pb-1.5">
        <EditorContent editor={editor} className="h-full" />
      </div>
      <div className="flex justify-end px-3 pb-2.5">
        <TextCounter length={toolbar?.length ?? 0} maxLength={maxLength} />
      </div>
    </div>
  );
}

function ToolbarGroup({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-1">{children}</div>;
}

interface ToolbarToggleProps extends Omit<
  ComponentProps<typeof Toggle>,
  "aria-label"
> {
  label: string;
}

function ToolbarToggle({ label, className, ...props }: ToolbarToggleProps) {
  return (
    <Toggle
      size="sm"
      aria-label={label}
      className={cn(toolbarToggleClassName, className)}
      {...props}
    />
  );
}
