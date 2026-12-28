import { describe, expect, it } from "vitest";

import { checkUpload, MAX_UPLOAD_SIZE, safeFileName } from "./uploads";

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(
    parts.flatMap((p) => (typeof p === "string" ? Array.from(p, (c) => c.charCodeAt(0)) : p))
  );
const PNG = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "data");
const PDF = bytes("%PDF-1.7 data");
const OLE = bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const zip = (...names: string[]) => bytes([0x50, 0x4b, 0x03, 0x04], names.join("..."));
const any = ["image", "document"] as const;

describe("checkUpload", () => {
  it("принимает настоящие файлы и берёт тип из содержимого", () => {
    expect(checkUpload(PNG, "фото щита.png", any)).toMatchObject({ mime: "image/png" });
    expect(checkUpload(PDF, "spec.PDF", any)).toMatchObject({ mime: "application/pdf" });
    expect(checkUpload(OLE, "price.xls", any)).toMatchObject({ mime: "application/vnd.ms-excel" });
    expect(checkUpload(zip("[Content_Types].xml", "xl/workbook.xml"), "a.xlsx", any)).toMatchObject(
      { mime: expect.stringContaining("spreadsheetml") }
    );
  });
  it("не принимает HTML, SVG и программы под чужим именем", () => {
    for (const fake of [bytes("<html><script>"), bytes("<svg onload="), bytes("MZ....")]) {
      expect(checkUpload(fake, "photo.png", any)).toHaveProperty("error");
      expect(checkUpload(fake, "spec.pdf", any)).toHaveProperty("error");
    }
  });
  it("не принимает обычный архив под видом Excel", () => {
    expect(checkUpload(zip("evil.exe"), "a.xlsx", any)).toHaveProperty("error");
  });
  it("не принимает посторонее расширение у настоящего файла", () => {
    expect(checkUpload(PDF, "spec.html", any)).toHaveProperty("error");
    expect(checkUpload(OLE, "setup.msi", any)).toHaveProperty("error");
  });
  it("исправляет расширение, если фото просто названо другим форматом", () => {
    expect(checkUpload(PNG, "photo.jpg", any)).toMatchObject({ safeName: "photo.png" });
  });
  it("соблюдает разрешённый вид и размер", () => {
    expect(checkUpload(PNG, "a.png", ["document"])).toHaveProperty("error");
    expect(checkUpload(new Uint8Array(0), "a.png", any)).toHaveProperty("error");
    const big = new Uint8Array(MAX_UPLOAD_SIZE + 1);
    big.set(PNG);
    expect(checkUpload(big, "a.png", any)).toHaveProperty("error");
  });
});

it("имя файла не выходит за пределы папки", () => {
  expect(safeFileName("../../admin/x.pdf", "pdf")).toBe("admin-x.pdf");
  expect(safeFileName("Счёт №5 (копия).pdf", "pdf")).toBe("Счёт-5-копия.pdf");
  expect(safeFileName(".pdf", "pdf")).toBe("file.pdf");
});
