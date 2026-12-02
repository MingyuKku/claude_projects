import { formatFileSize } from "./format-file-size";

const MB = 1024 * 1024;

it("파일 용량을 카드 표기로 바꾼다", () => {
  expect(formatFileSize(512)).toBe("512B");
  expect(formatFileSize(2560)).toBe("2.5KB");
  expect(formatFileSize(2.5 * MB)).toBe("2.5MB");
  expect(formatFileSize(30 * MB)).toBe("30MB");
});
