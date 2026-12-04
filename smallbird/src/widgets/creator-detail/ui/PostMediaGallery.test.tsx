import { render, screen } from "@testing-library/react";

import { PostMediaGallery } from "./PostMediaGallery";

const VIDEO_URL =
  "https://scontent.cdninstagram.com/o1/v/clip.mp4?_nc_cat=110&oe=6B177D40";
const IMAGE_URL = "https://scontent.cdninstagram.com/v/photo.jpg?oe=6B177D40";

afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  // 캐러셀(embla)이 matchMedia·IntersectionObserver·ResizeObserver를 쓰는데 jsdom에는 없음.
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  class ObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", ObserverStub);
  vi.stubGlobal("ResizeObserver", ObserverStub);
});

describe("PostMediaGallery", () => {
  it("영상 파일 주소는 이미지가 아니라 재생 가능한 영상으로 보여 준다", () => {
    const { container } = render(
      <PostMediaGallery urls={[VIDEO_URL]} isVideo />,
    );

    expect(container.querySelector("video")).toHaveAttribute("src", VIDEO_URL);
    expect(
      screen.queryByRole("img", { name: "미디어 1" }),
    ).not.toBeInTheDocument();
  });

  it("이미지 주소는 이미지로 보여 준다", () => {
    const { container } = render(
      <PostMediaGallery urls={[IMAGE_URL]} isVideo={false} />,
    );

    expect(screen.getByRole("img", { name: "미디어 1" })).toHaveAttribute(
      "src",
      IMAGE_URL,
    );
    expect(container.querySelector("video")).not.toBeInTheDocument();
  });
});
