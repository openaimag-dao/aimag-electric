import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { toMarketplaceJpeg } from "./marketplace-photo";

async function convert(width: number, height: number) {
  const source = await sharp({
    create: { width, height, channels: 4, background: { r: 200, g: 0, b: 0, alpha: 1 } },
  })
    .webp()
    .toBuffer();
  const jpeg = await toMarketplaceJpeg(source);
  const { format, width: w, height: h } = await sharp(jpeg).metadata();
  const corner = await sharp(jpeg)
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .raw()
    .toBuffer();
  return { format, size: [w, h], whiteCorner: corner.every((channel) => channel > 245) };
}

describe("toMarketplaceJpeg", () => {
  it("puts small photos on a white square of the required size", async () => {
    expect(await convert(187, 112)).toEqual({
      format: "jpeg",
      size: [600, 600],
      whiteCorner: true,
    });
    expect((await convert(470, 470)).size).toEqual([600, 600]);
  });

  it("adds margins to a long narrow photo without changing its length", async () => {
    expect(await convert(1000, 300)).toMatchObject({ size: [1000, 600], whiteCorner: true });
  });

  it("keeps large photos as they are and shrinks huge ones", async () => {
    expect(await convert(1000, 1000)).toMatchObject({ size: [1000, 1000], whiteCorner: false });
    expect((await convert(3000, 1500)).size).toEqual([1500, 750]);
  });
});
