import { describe, expect, it } from "vitest";

import { toPaletteColor } from "./palette";

describe("toPaletteColor", () => {
  it("팔레트 색은 대문자 hex로 맞춘다", () => {
    expect(toPaletteColor("#F8484C")).toBe("#F8484C");
    expect(toPaletteColor("#f8484c")).toBe("#F8484C");
    expect(toPaletteColor(" #000 ")).toBe("#000000");
  });

  it("rgb() · 불투명 rgba()는 같은 팔레트 색으로 읽는다", () => {
    expect(toPaletteColor("rgb(248, 72, 76)")).toBe("#F8484C");
    expect(toPaletteColor("rgba(255,255,255,1)")).toBe("#FFFFFF");
  });

  it("팔레트 밖 색 · 반투명 · 색 이름 · 잘못된 값은 null이다", () => {
    expect(toPaletteColor("#123456")).toBeNull();
    expect(toPaletteColor("rgb(255, 0, 0)")).toBeNull();
    expect(toPaletteColor("rgba(248, 72, 76, 0.5)")).toBeNull();
    expect(toPaletteColor("red")).toBeNull();
    expect(toPaletteColor("rgb(300, 0, 0)")).toBeNull();
    expect(toPaletteColor(null)).toBeNull();
    expect(toPaletteColor(undefined)).toBeNull();
  });
});
