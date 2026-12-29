import { describe, it, expect } from "vitest";
import { buildPreview, type ImportContext } from "./validators";

function ctx(partial?: Partial<ImportContext>): ImportContext {
  return {
    categorySlugs: new Set(["kabeli"]),
    categoryTitleToSlug: new Map([["кабели", "kabeli"]]),
    brandSlugs: new Set(["kazenergokabel"]),
    brandNameToSlug: new Map([["казэнергокабель", "kazenergokabel"]]),
    productSkus: new Set(["EXISTING-1"]),
    warehouseCodes: new Set(["SHY"]),
    warehouseNameToCode: new Map([["шымкент", "SHY"]]),
    supplierNames: new Set(["тоо кабель"]),
    attributesByLowerKey: new Map([["voltage", { key: "voltage", type: "NUMBER" }]]),
    ...partial,
  };
}

describe("buildPreview · products", () => {
  it("marks a new valid product as create", () => {
    const rows = [
      {
        sku: "VVG-3",
        title: "Кабель ВВГ 3",
        category: "kabeli",
        brand: "kazenergokabel",
        price: "420",
        stock: "100",
      },
    ];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].action).toBe("create");
    expect(pv.counts.errors).toBe(0);
  });

  it("marks an existing SKU as update", () => {
    const rows = [
      { sku: "EXISTING-1", title: "Обновление", category: "kabeli", brand: "kazenergokabel" },
    ];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].action).toBe("update");
  });

  it("errors when the category cannot be resolved", () => {
    const rows = [{ sku: "X-1", title: "Товар", category: "unknown-cat", brand: "kazenergokabel" }];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].action).toBe("skip");
    expect(pv.rows[0].issues.some((i) => i.level === "error")).toBe(true);
  });

  it("resolves category by Russian title", () => {
    const rows = [{ sku: "X-2", title: "Товар", category: "Кабели", brand: "Казэнергокабель" }];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].action).toBe("create");
  });

  it("lets later rows reference categories created earlier in the same file", () => {
    const rows = [{ slug: "novaya", title: "Новая категория" }];
    const pv = buildPreview("categories", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].action).toBe("create");
  });

  it("accepts a known attr: column and carries the raw value through", () => {
    const rows = [
      {
        sku: "X-3",
        title: "Товар",
        category: "kabeli",
        brand: "kazenergokabel",
        "attr:voltage": "10",
      },
    ];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].issues).toHaveLength(0);
    expect((pv.rows[0].data as Record<string, string>)["attr:voltage"]).toBe("10");
  });

  it("warns (but still creates) on an unrecognized attr: column", () => {
    const rows = [
      {
        sku: "X-4",
        title: "Товар",
        category: "kabeli",
        brand: "kazenergokabel",
        "attr:unknownSpec": "foo",
      },
    ];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].action).toBe("create");
    expect(
      pv.rows[0].issues.some((i) => i.level === "warning" && i.message.includes("unknownSpec"))
    ).toBe(true);
  });

  it("warns on a non-numeric value for a NUMBER-typed attr: column", () => {
    const rows = [
      {
        sku: "X-5",
        title: "Товар",
        category: "kabeli",
        brand: "kazenergokabel",
        "attr:voltage": "десять",
      },
    ];
    const pv = buildPreview("products", rows, [], "t.xlsx", ctx());
    expect(
      pv.rows[0].issues.some((i) => i.level === "warning" && i.column === "attr:voltage")
    ).toBe(true);
  });
});

describe("buildPreview · stock", () => {
  it("errors when the warehouse is unknown", () => {
    const rows = [{ sku: "EXISTING-1", warehouse: "NOPE", quantity: "5" }];
    const pv = buildPreview("stock", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].issues.some((i) => i.level === "error")).toBe(true);
  });
  it("accepts a known warehouse code and product", () => {
    const rows = [{ sku: "EXISTING-1", warehouse: "SHY", quantity: "5" }];
    const pv = buildPreview("stock", rows, [], "t.xlsx", ctx());
    expect(pv.rows[0].issues.filter((i) => i.level === "error")).toHaveLength(0);
  });
});

describe("buildPreview · чего нет в файле, то не меняется", () => {
  const row = { sku: "EXISTING-1", title: "Т", category: "kabeli", brand: "kazenergokabel" };
  const data = (over = {}) =>
    buildPreview("products", [{ ...row, ...over }], [], "t.xlsx", ctx()).rows[0].data;

  it("у существующего товара не появляются значения по умолчанию", () => {
    expect(data()).toMatchObject({ slug: null, popularity: null, badge: null, published: null });
  });
  it("адрес меняется, только если он указан в файле", () => {
    expect(data({ slug: "novyy-adres" }).slug).toBe("novyy-adres");
    expect(data({ sku: "NEW-1" }).slug).toBe("new-1");
  });
  it("разные виды цен одного товара — не повтор", () => {
    const rows = [
      { sku: "EXISTING-1", price: "10", kind: "BASE" },
      { sku: "EXISTING-1", price: "9", kind: "WHOLESALE" },
    ];
    expect(buildPreview("prices", rows, [], "t.xlsx", ctx()).counts.warnings).toBe(0);
  });
  it("номера строк учитывают предыдущие части файла", () => {
    expect(buildPreview("products", [row], [], "t.xlsx", ctx(), 200).rows[0].row).toBe(202);
  });
});

describe("buildPreview · costs", () => {
  const row = (r: Record<string, string>) =>
    buildPreview(
      "costs",
      [{ sku: "EXISTING-1", supplier: "ТОО Кабель", cost: "350,5", ...r }],
      [],
      "",
      ctx()
    ).rows[0];

  it("reads a price; an empty VAT cell means included", () => {
    expect(row({})).toMatchObject({
      action: "update",
      data: { cost: 350.5, extra: 0, vatIncluded: true },
    });
    expect(row({ vat: "нет", extra: "5" }).data).toMatchObject({ extra: 5, vatIncluded: false });
  });

  it("skips unknown suppliers, products and bad numbers", () => {
    const wrong: Record<string, string>[] = [
      { supplier: "Кто-то" },
      { sku: "NOPE" },
      { cost: "0" },
      { cost: "дорого" },
      { extra: "-1" },
    ];
    for (const bad of wrong) {
      expect(row(bad).action).toBe("skip");
    }
  });
});
