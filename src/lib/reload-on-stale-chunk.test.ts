import { describe, expect, it } from "vitest";

import { isStaleChunkError } from "./reload-on-stale-chunk";

describe("isStaleChunkError", () => {
  it("recognises chunk and fetch failures", () => {
    const chunk = new Error("Loading chunk 123 failed.");
    chunk.name = "ChunkLoadError";
    expect(isStaleChunkError(chunk)).toBe(true);
    expect(isStaleChunkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isStaleChunkError(new Error("Failed to fetch dynamically imported module: /x.js"))).toBe(
      true
    );
  });

  it("ignores ordinary errors", () => {
    expect(isStaleChunkError(new Error("Cannot read properties of undefined"))).toBe(false);
    expect(isStaleChunkError(null)).toBe(false);
    expect(isStaleChunkError("Failed to fetch")).toBe(false);
  });
});
