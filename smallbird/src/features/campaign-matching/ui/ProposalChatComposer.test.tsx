import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { serverApiV3 } from "@/shared/api";

import { ProposalChatComposer } from "./ProposalChatComposer";

import type * as SharedApi from "@/shared/api";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  serverApiV3: { post: vi.fn() },
}));

const post = vi.mocked(serverApiV3.post);
const isUpload = (url: string) => url.startsWith("/help/message/");

describe("ProposalChatComposer", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
    post.mockReset();
    vi.mocked(toast.error).mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("글을 보낸 뒤 두 번째 첨부가 실패하면 글·보낸 첨부는 비우고 실패한 첨부만 남긴 채 안내한다", async () => {
    const user = userEvent.setup();
    const onSent = vi.fn();
    let uploads = 0;
    post.mockImplementation(async (url: string) => {
      if (!isUpload(url)) return { result: true };
      uploads += 1;
      if (uploads === 2) throw new Error("upload");
      return {
        result: true,
        url: "https://example.com/a.png",
        attachmentIdx: 1,
        fileName: "a.png",
        fileSize: 1,
      };
    });
    render(<ProposalChatComposer proposalIdx={9} onSent={onSent} />);

    const input = screen.getByRole("textbox");
    await user.type(input, "안녕하세요");
    await user.upload(
      document.querySelector<HTMLInputElement>("input[type=file]")!,
      [
        new File(["x"], "a.png", { type: "image/png" }),
        new File(["x"], "b.png", { type: "image/png" }),
      ],
    );
    await user.click(screen.getByRole("button", { name: "전송" }));

    await waitFor(() => expect(onSent).toHaveBeenCalledOnce());
    const messages = post.mock.calls
      .filter(([url]) => !isUpload(url as string))
      .map(([, body]) => body);
    expect(messages).toEqual([
      { body: "안녕하세요", attachmentIdx: null },
      { body: "", attachmentIdx: 1 },
    ]);
    expect(input).toHaveValue("");
    expect(
      screen.queryByRole("img", { name: "a.png" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "b.png" })).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledOnce();
  });
});
