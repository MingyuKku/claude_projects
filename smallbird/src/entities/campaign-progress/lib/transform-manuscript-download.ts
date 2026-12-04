import type { ManuscriptFile } from "../model/manuscript-download";
import type { manuscriptDownloadInfoSchema } from "../model/manuscript-download-schema";
import type { z } from "zod";

export function transformManuscriptFiles(
  response: z.infer<typeof manuscriptDownloadInfoSchema>,
): ManuscriptFile[] {
  // 명세(REQ-14-0102)가 PDF 또는 Word라 HTML은 뺌.
  return response.versions.flatMap((item) =>
    item.files
      .filter((file) => file.format !== "HTML")
      .map((file) => ({
        version: item.version,
        format: file.format,
        fileName: file.fileName,
        fileSize: file.fileSize,
        registeredAt: item.registeredAt,
      })),
  );
}

/**
 * 원고 다운로드 HTML(`<h1>`제목 + 본문 + 끝의 "첨부파일" 목록)에서 본문만 꺼냄. 이 머리·꼬리 형식은 서버가
 * 만드는 파일 형식(B-37)이라 화면 문구가 아님.
 */
export function manuscriptBodyFromDownload(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  if (body.firstElementChild?.tagName === "H1") body.firstElementChild.remove();
  const list = body.lastElementChild;
  const heading = list?.previousElementSibling;
  if (
    list?.tagName === "UL" &&
    heading?.tagName === "H2" &&
    heading.textContent === "첨부파일"
  ) {
    list.remove();
    heading.remove();
  }
  return body.innerHTML;
}
