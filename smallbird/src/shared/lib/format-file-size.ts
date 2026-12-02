/** 첨부·원고 파일 용량 표기(Figma "2.5MB"). 1024 단위, 소수 첫째 자리까지. */
export function formatFileSize(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 ? value : Math.round(value * 10) / 10;
  return `${rounded}${units[unit]}`;
}
