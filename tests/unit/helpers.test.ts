import { describe, expect, it } from "vitest";
import { asHttpUrl, eventLink } from "@/lib/url";
import { checkPickedImage, fitWithin } from "@/lib/images";
import { limits } from "@/lib/limits";

describe("asHttpUrl", () => {
  it("links http and https locations", () => {
    expect(asHttpUrl("https://meet.example.com/abc")).toBe("https://meet.example.com/abc");
    expect(asHttpUrl("  http://example.com  ")).toBe("http://example.com/");
  });

  it("never links anything else", () => {
    expect(asHttpUrl("javascript:alert(1)")).toBeNull();
    expect(asHttpUrl("123 Main St, Denver")).toBeNull();
    expect(asHttpUrl("https://example.com is the link")).toBeNull();
    expect(asHttpUrl("ftp://example.com")).toBeNull();
  });
});

describe("eventLink", () => {
  it("builds the /e/?id= link", () => {
    expect(eventLink("https://example.com", "abc-123")).toBe("https://example.com/e/?id=abc-123");
  });
});

describe("images", () => {
  it("scales down to the longest edge and never up", () => {
    expect(fitWithin(4000, 3000, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
  });

  it("accepts photos, rejects other files and oversized photos", () => {
    expect(checkPickedImage({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(checkPickedImage({ type: "application/pdf", size: 1000 })).toMatch(/isn't a photo/);
    expect(checkPickedImage({ type: "image/png", size: limits.photoPickMaxBytes + 1 })).toMatch(/too big/);
    expect(checkPickedImage({ type: "image/png", size: limits.photoPickMaxBytes })).toBeNull();
  });
});
