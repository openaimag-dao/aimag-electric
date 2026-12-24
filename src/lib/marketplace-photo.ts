import sharp from "sharp";

/** Marketplaces ask for at least 500 px a side and accept up to 10 MB. */
const MAX_SIDE = 1500;
const MIN_SIDE = 600;
/** Small photos are enlarged no more than this, the rest is white margin. */
const MAX_ENLARGEMENT = 2;

/** Product photo as a JPEG on white, large enough for a marketplace to accept it. */
export async function toMarketplaceJpeg(source: Buffer): Promise<Buffer> {
  const upright = await sharp(source).rotate().toBuffer({ resolveWithObject: true });
  const longest = Math.max(upright.info.width, upright.info.height);
  const scale =
    longest < MIN_SIDE
      ? Math.min(MAX_ENLARGEMENT, MIN_SIDE / longest)
      : Math.min(1, MAX_SIDE / longest);
  const width = Math.max(1, Math.round(upright.info.width * scale));
  const height = Math.max(1, Math.round(upright.info.height * scale));
  const padX = Math.max(0, MIN_SIDE - width);
  const padY = Math.max(0, MIN_SIDE - height);
  const background = "#ffffff";

  return sharp(upright.data)
    .resize({ width, height, fit: "fill" })
    .flatten({ background })
    .extend({
      left: Math.floor(padX / 2),
      right: Math.ceil(padX / 2),
      top: Math.floor(padY / 2),
      bottom: Math.ceil(padY / 2),
      background,
    })
    .jpeg({ quality: 85 })
    .toBuffer();
}
