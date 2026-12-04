import type { ManuscriptDraft } from "../model/manuscript-draft";

type DraftText = Pick<ManuscriptDraft, "title" | "content">;

interface MediaFile {
  url: string | null | undefined;
  fileName: string | null | undefined;
}

/**
 * 본문 `<img>` 주소를 파일 목록 주소로 바꿈(광고주 v2 `utilReplaceSameAltImgTag`와 같음).
 * 저장된 본문에는 오류 이미지·만료 주소가 남아 있을 수 있어, 파일명(alt)이 같은 파일의 주소로 맞춤.
 */
export function transformManuscriptDraft(
  text: { title: string; content: string },
  files: MediaFile[],
): DraftText {
  const urlByName = new Map(
    files.flatMap((file) =>
      file.url && file.fileName ? [[file.fileName, file.url] as const] : [],
    ),
  );
  if (urlByName.size === 0 || !text.content.includes("<img"))
    return { title: text.title, content: text.content };
  const doc = new DOMParser().parseFromString(text.content, "text/html");
  doc.querySelectorAll("img[alt]").forEach((img) => {
    const url = urlByName.get(img.getAttribute("alt") ?? "");
    if (url) img.setAttribute("src", url);
  });
  return { title: text.title, content: doc.body.innerHTML };
}
