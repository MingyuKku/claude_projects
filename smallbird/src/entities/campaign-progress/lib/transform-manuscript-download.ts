import type { ManuscriptFile } from "../model/manuscript-download";
import type { manuscriptDownloadInfoSchema } from "../model/manuscript-download-schema";
import type { z } from "zod";

export function transformManuscriptFiles(
  response: z.infer<typeof manuscriptDownloadInfoSchema>,
): ManuscriptFile[] {
  return response.versions.map((item) => ({
    version: item.version,
    fileName: item.fileName,
    fileSize: item.fileSize,
    registeredAt: item.registeredAt,
  }));
}
