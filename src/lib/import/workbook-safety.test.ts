import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import { rowsToWorkbook } from "./parse-sheet";

describe("выгрузка в Excel", () => {
  it("текст, похожий на формулу, остаётся текстом", () => {
    const evil = ["=1+1", "+1+1", "-1+1", "@SUM(A1)", '=HYPERLINK("https://x.example")'];
    const book = XLSX.read(rowsToWorkbook(evil.map((Название) => ({ Название }))));
    const sheet = book.Sheets[book.SheetNames[0]];
    evil.forEach((value, i) => {
      const cell = sheet[`A${i + 2}`];
      expect(cell).toMatchObject({ t: "s", v: value });
      expect(cell.f).toBeUndefined();
    });
  });
});
