// flag-icons 래퍼: 라이브러리를 교체할 때 이 파일만 고치면 됨.
// 국기 파일은 주소만 묶고(인라인 안 함) 화면에 나온 국기만 받음.
const FLAG_URLS = import.meta.glob<string>(
  "/node_modules/flag-icons/flags/4x3/*.svg",
  { query: "?url&no-inline", import: "default", eager: true },
);

/** 두 글자 국가 코드 → 4:3 국기 SVG 주소. 없는 코드면 null. */
export function getCountryFlagUrl(code: string): string | null {
  if (!/^[a-z]{2}$/i.test(code)) return null;
  return (
    FLAG_URLS[`/node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`] ??
    null
  );
}
