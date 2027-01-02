import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { industrialCables } from "../src/config/industrial-cables";

test.describe("Публичные страницы", () => {
  test("мобильный Каталог открывает категории слева без перехода с главной", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("navigation", { name: "Категории товаров", exact: true })
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Каталог", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    const dialog = page.getByRole("dialog", { name: "Категории товаров" });
    await expect(dialog).toBeVisible();
    await expect.poll(async () => (await dialog.boundingBox())?.x).toBe(0);
    await expect(dialog.getByRole("combobox", { name: "Поиск по каталогу" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.getByRole("button", { name: "Каталог", exact: true }).click();
    const category = dialog.locator('a[href*="?cat="]').last();
    const href = await category.getAttribute("href");
    expect(href).toBeTruthy();
    await category.scrollIntoViewIfNeeded();
    await category.click();
    await expect(page).toHaveURL((url) => url.pathname + url.search === href);
    await expect(dialog).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
    await page.getByRole("button", { name: "Каталог", exact: true }).click();
    await dialog.getByRole("link", { name: "Все товары", exact: true }).click();
    await expect(page).toHaveURL(/\/catalog$/);
  });
  test("поиск в боковом каталоге закрывает панель и остаётся в шапке", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(
      page.locator("header").getByRole("combobox", { name: "Поиск по каталогу" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Каталог", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Категории товаров" });
    await dialog.getByRole("combobox", { name: "Поиск по каталогу" }).fill("кабель");
    await dialog.getByRole("combobox", { name: "Поиск по каталогу" }).press("Enter");
    await expect(page).toHaveURL(
      (url) => url.pathname === "/catalog" && url.searchParams.get("q") === "кабель"
    );
    await expect(dialog).toHaveCount(0);
    await expect(
      page.locator("header").getByRole("combobox", { name: "Поиск по каталогу" })
    ).toBeVisible();
  });
  test("тип товара фильтруется в боковой панели и сохраняется в URL", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    // "Тип" is filled by the seed's enrichment step (scripts/enrich-catalog.ts logic).
    await page.goto("/catalog?cat=avtomaty");
    const sidebar = page
      .locator("aside")
      .filter({ has: page.getByRole("heading", { name: "Фильтры", exact: true }) });
    const typeTrigger = sidebar.getByRole("button", { name: "Тип", exact: true });
    await expect(typeTrigger).toBeVisible();
    const contentId = await typeTrigger.getAttribute("aria-controls");
    const option = sidebar.locator(`[id="${contentId}"] label`).first();
    const expected = (await option.locator("span.font-mono").innerText()).trim();
    await option.getByRole("checkbox").click();
    await expect(page).toHaveURL((url) => Boolean(url.searchParams.get("attr:catalogType")));
    await expect(page.getByRole("main").getByText(/^Показано/)).toContainText(`из ${expected}`);
    await page.reload();
    await expect(sidebar.getByRole("checkbox", { checked: true })).toHaveCount(1);
  });
  test("у автоматов фильтры по току и характеристике, без материала и жил", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/catalog?cat=avtomaty");
    const sidebar = page
      .locator("aside")
      .filter({ has: page.getByRole("heading", { name: "Фильтры", exact: true }) });
    await expect(
      sidebar.getByRole("button", { name: "Номинальный ток, А", exact: true })
    ).toBeVisible();
    await expect(
      sidebar.getByRole("button", { name: "Характеристика", exact: true })
    ).toBeVisible();
    await expect(sidebar.getByRole("button", { name: "Материал", exact: true })).toHaveCount(0);
    await expect(sidebar.getByRole("button", { name: "Количество жил", exact: true })).toHaveCount(
      0
    );
  });
  test("марки кабеля сгруппированы и размеры идут по порядку через страницы", async ({ page }) => {
    const query = new URLSearchParams({ "attr:cableMark": "ВВГ,АВВГ,ВБбШв,КГ,ПвБбШп" });
    await page.goto(`/catalog?${query}`);
    const titles = page.getByRole("main").locator("article h3");
    await expect(titles.first()).toBeVisible();
    const first = await titles.allTextContents();
    // With 24 per page a small seed fits on one page; check the page boundary only when there is one.
    query.set("page", "2");
    const second = await page.goto(`/catalog?${query}`);
    let rest: string[] = [];
    if (second?.status() !== 404) {
      await expect(titles.first()).toBeVisible();
      rest = await titles.allTextContents();
    }
    const all = [...first, ...rest].map((title) => {
      const match = title.trim().match(/^Кабель (\S+) (\d+)\s*[×хx]\s*(\d+(?:[.,]\d+)?)/);
      expect(match).not.toBeNull();
      return {
        mark: match![1],
        cores: Number(match![2]),
        size: Number(match![3].replace(",", ".")),
      };
    });
    const runs = all
      .filter((item, index) => index === 0 || item.mark !== all[index - 1].mark)
      .map((item) => item.mark);
    expect(runs.length).toBe(new Set(runs).size);
    for (let index = 1; index < all.length; index++) {
      const previous = all[index - 1],
        current = all[index];
      if (previous.mark === current.mark) {
        expect(
          current.cores > previous.cores ||
            (current.cores === previous.cores && current.size >= previous.size)
        ).toBe(true);
      }
    }
  });
  test("разные написания размера находят ту же подборку кабелей", async ({ page }) => {
    await page.goto(`/catalog?${new URLSearchParams({ q: "2 x 2,5" })}`);
    const cards = page.getByRole("main").locator("article h3 a");
    await expect(cards.first()).toBeVisible();
    const first = await cards.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href"))
    );
    for (const title of await cards.allTextContents()) {
      expect(title).not.toMatch(/\s{2,}/);
      expect(title).toContain("2×2,5");
    }
    await page.goto(`/catalog?${new URLSearchParams({ q: "2×2.5" })}`);
    await expect(cards.first()).toBeVisible();
    expect(
      await cards.evaluateAll((links) => links.map((link) => link.getAttribute("href")))
    ).toEqual(first);
  });
  for (const [slug, name, request] of [
    ["vvgng-ls", "ВВГнг(А)-LS", "ВВГнг\\(А\\)-LS 3×2,5"],
    ["avvg", "АВВГ", "АВВГ 4×16"],
    ["apvbshv", "АПвБШв", "АПвБШв 3×95"],
    ["asbl-10", "АСБл-10", "АСБл 3×95"],
    ["kvvg", "КВВГ", "КВВГ 7×1,5"],
    ["kg", "КГ", "КГ 3×2,5"],
    ["vbshv", "ВБШв", "ВБШв 4×16"],
    ["avbshv", "АВБШв", "АВБШв 4×25"],
  ]) {
    test(`страница кабеля ${slug}: переход из подборки и запрос`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/promyshlennye-kabeli");
      await page.getByRole("link", { name: `Подбор и заказ кабеля ${name}`, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
      const breadcrumbs = page.getByRole("navigation", { name: "Путь страницы" });
      await expect(
        breadcrumbs.getByRole("link", { name: "Все промышленные кабели" })
      ).toHaveAttribute("href", "/promyshlennye-kabeli");
      await expect(breadcrumbs.locator('[aria-current="page"]')).toHaveText(`Кабель ${name}`);
      const structuredData = (
        await page.locator('script[type="application/ld+json"]').allTextContents()
      ).map((text) => JSON.parse(text));
      const breadcrumbData = structuredData.find((data) => data["@type"] === "BreadcrumbList");
      expect(breadcrumbData.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "Главная", item: "https://www.aimag.kz/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "Все промышленные кабели",
          item: "https://www.aimag.kz/promyshlennye-kabeli",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: `Кабель ${name}`,
          item: `https://www.aimag.kz/promyshlennye-kabeli/${slug}`,
        },
      ]);
      // As search engines see it: the page loaded by its address. After an in-site
      // transition Next sometimes keeps the previous page's tag next to the new one.
      await page.reload();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        `https://www.aimag.kz/promyshlennye-kabeli/${slug}`
      );
      await expect(
        page.getByRole("main").getByRole("button", { name: /^Запросить цену / })
      ).toHaveCount(4);
      await page
        .getByRole("main")
        .getByRole("button", { name: /^Запросить цену / })
        .first()
        .click();
      await expect(page.getByRole("dialog").getByLabel("Что нужно", { exact: true })).toHaveValue(
        new RegExp(request)
      );
    });
  }
  test("неизвестная марка кабеля возвращает 404", async ({ page }) => {
    const response = await page.goto("/promyshlennye-kabeli/unknown-cable");
    expect(response?.status()).toBe(404);
  });
  test("промышленные кабели: выбор размера передаётся в запрос цены", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/promyshlennye-kabeli");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Промышленные кабели");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://www.aimag.kz/promyshlennye-kabeli"
    );
    const main = page.getByRole("main");
    const expectedQuoteButtons = industrialCables.reduce((sum, item) => sum + item.sizes.length, 0);
    await expect(main.getByRole("button", { name: /^Запросить цену / })).toHaveCount(
      expectedQuoteButtons
    );
    await main.getByRole("button", { name: "Запросить цену АСБл 3×120", exact: true }).click();
    const message = page.getByRole("dialog").getByLabel("Что нужно", { exact: true });
    await expect(message).toHaveValue(/кабеля АСБл 3×120 мм²/);
    await expect(message).toHaveValue(/10 кВ/);
    await expect(message).toHaveValue(/Длина, м:/);
  });
  for (const [slug, catalog] of [
    ["komplektaciya-bronirovannoy-kabelnoy-linii", "/promyshlennye-kabeli"],
    ["kupit-kabelnye-mufty-kazakhstan", "/catalog?cat=kabelnaya-armatura"],
    ["kupit-sip-3-kazakhstan", "/kabeli-sip"],
    ["kupit-sip-4-kazakhstan", "/kabeli-sip"],
    ["kupit-vvgng-kazakhstan", "/promyshlennye-kabeli/vvgng-ls"],
    ["kupit-izolyatory-kazakhstan", "/catalog?cat=izolyatory-armatura"],
    ["kupit-silovoy-transformator-kazakhstan", "/catalog?cat=vysokovoltnoe"],
    ["kupit-ktp-kazakhstan", "/catalog?cat=vysokovoltnoe"],
    ["komplektaciya-obekta-elektromontazh-pod-klyuch", "/elektromontazh"],
  ]) {
    test(`статья о закупке ${slug}: ссылки и запрос КП`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/blog/${slug}`);
      const main = page.getByRole("main");
      const title = await main.getByRole("heading", { level: 1 }).innerText();
      await expect(
        main.getByRole("navigation", { name: "Путь страницы" }).locator('[aria-current="page"]')
      ).toHaveText(title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        `https://www.aimag.kz/blog/${slug}`
      );
      await expect(main.locator(`a[href="${catalog}"]`).first()).toBeVisible();
      await expect(main.locator('a[href^="/blog/kupit-"]').first()).toBeVisible();
      await main.getByRole("button", { name: "Запросить КП", exact: true }).click();
      const request = await page
        .getByRole("dialog")
        .getByLabel("Что нужно", { exact: true })
        .inputValue();
      expect(request).toContain(`Нужен подбор по теме «${title}».`);
      expect(request).toContain("Город доставки: ");
      expect(request).toContain("Желаемый срок поставки: ");
      if (slug === "kupit-ktp-kazakhstan")
        expect(request).toContain("Мощность, напряжения и исполнение КТП: ");
      if (slug === "kupit-vvgng-kazakhstan")
        expect(request).toContain("Длина по каждой позиции, м: ");
      if (slug === "komplektaciya-obekta-elektromontazh-pod-klyuch") {
        await page.getByRole("dialog").getByRole("button", { name: "Закрыть" }).click();
        await main.locator('a[href="/elektromontazh"]').first().click();
        await expect(page).toHaveURL(/\/elektromontazh$/);
        await expect(
          page.getByRole("link", { name: "Как подготовить заявку на объект" })
        ).toHaveAttribute("href", `/blog/${slug}`);
      }
    });
  }

  test("каталог на телефоне: компактные карточки и быстрый выбор раздела", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/catalog");
    const card = page.getByRole("main").locator("article").first();
    expect((await card.boundingBox())!.height).toBeLessThan(300);
    const picks = page.getByRole("navigation", { name: "Разделы каталога" });
    await picks.getByRole("button").first().click();
    await expect(page).toHaveURL(/[?&]cat=/);
    await page.getByRole("button", { name: "Все разделы" }).click();
    await expect(page).not.toHaveURL(/[?&]cat=/);
  });

  test("вид «Списком» сохраняется после перезагрузки", async ({ page }) => {
    await page.goto("/catalog");
    const list = page.getByRole("button", { name: "Списком", exact: true });
    await list.click();
    await expect(list).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(list).toHaveAttribute("aria-pressed", "true");
  });

  test("руководства категории доступны на мобильном экране и скрыты в поиске", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/catalog?cat=armatura-sip");
    const guides = page.getByRole("navigation", { name: "Руководства по категории" });
    await expect(guides.getByRole("link")).toHaveCount(2);
    await guides.locator('a[href="/blog/kupit-sip-4-kazakhstan"]').click();
    await expect(page).toHaveURL(/\/blog\/kupit-sip-4-kazakhstan$/);
    await page.goto("/catalog?cat=armatura-sip&q=зажим");
    await expect(guides).toHaveCount(0);
  });

  test("темы блога: мобильная навигация и переход к заказу кабеля", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/blog");
    await page
      .getByRole("navigation", { name: "Темы блога" })
      .getByRole("link", { name: "Кабели и провода" })
      .click();
    await expect(page).toHaveURL(/\/blog#cables$/);
    const section = page.locator("section#cables");
    await section
      .getByRole("link", { name: "Купить кабель ВВГнг в Казахстане: маркировка, цена и заказ" })
      .click();
    await expect(
      page.getByRole("main").getByRole("link", { name: "Кабели и провода", exact: true })
    ).toHaveAttribute("href", "/blog#cables");
    await page
      .getByRole("link", { name: "Выбрать размер ВВГнг(А)-LS и запросить цену →", exact: true })
      .click();
    await expect(page).toHaveURL(/\/promyshlennye-kabeli\/vvgng-ls$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ВВГнг(А)-LS");
  });

  test("статья ведёт к товарам и передаёт тему в запрос КП", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/blog/avtomaticheskie-vyklyuchateli-b-c-d");
    const title = await page.getByRole("heading", { level: 1 }).innerText();
    // A long heading has a shorter title, so that search results show all of it.
    expect((await page.title()).length).toBeLessThanOrEqual(65);
    expect(title.length).toBeGreaterThan(65);
    const articleData = await page.locator('script[type="application/ld+json"]').allTextContents();
    const article = articleData
      .map((text) => JSON.parse(text))
      .find((data) => data["@type"] === "BlogPosting");
    expect(article).toMatchObject({
      headline: title,
      datePublished: "2026-03-16",
      inLanguage: "ru",
    });
    await expect(
      page.getByRole("link", { name: /Посмотреть автоматические выключатели/ })
    ).toHaveAttribute("href", "/catalog?cat=avtomaty");
    await page.getByRole("button", { name: "Запросить КП", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Что нужно", { exact: true })).toHaveValue(
      `Нужен подбор по теме «${title}».\nТовары и количество: \nГород доставки: \nЖелаемый срок поставки: `
    );
    await dialog.getByRole("button", { name: "Закрыть", exact: true }).click();
    await page.getByRole("link", { name: /Посмотреть автоматические выключатели/ }).click();
    await expect(page).toHaveURL(/\/catalog\?cat=avtomaty$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
  test("главная загружается и содержит бренд", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/AIMAG ELECTRIC/i);
  });

  test("каталог открывается", async ({ page }) => {
    await page.goto("/catalog");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("страница входа доступна", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel(/e-mail/i)).toBeVisible();
    await expect(page.getByLabel(/пароль/i)).toBeVisible();
  });
});

test("заявка на электромонтаж сохраняется с адресом страницы", async ({ page }) => {
  const company = `Тест электромонтаж ${crypto.randomUUID()}`;
  await page.goto("/?utm_source=google&utm_medium=cpc&utm_campaign=installation_test");
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("aimag-campaign-v1")))
    .not.toBeNull();
  await page.getByRole("link", { name: "Электромонтаж", exact: true }).first().click();
  await expect(page).toHaveURL(/\/elektromontazh$/);
  await page.getByLabel("Компания").fill(company);
  await page.getByLabel("Контактное лицо").fill("Тестовый клиент");
  await page.getByLabel("Телефон").fill("+7 700 000 00 00");
  await page.getByLabel("Что нужно").fill("Тестовая заявка: монтаж освещения на объекте");
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(page.getByText("Заявка отправлена")).toBeVisible();

  const prisma = new PrismaClient();
  try {
    await expect
      .poll(async () => {
        const quote = await prisma.quote.findFirst({
          where: { company },
          select: { sourcePath: true },
        });
        return quote?.sourcePath;
      })
      .toBe("/elektromontazh");
    const quote = await prisma.quote.findFirstOrThrow({ where: { company } });
    expect(quote.utmSource).toBe("google");
    expect(quote.utmMedium).toBe("cpc");
    expect(quote.utmCampaign).toBe("installation_test");
    const notification = await prisma.notification.findFirst({
      where: { type: "quote.created", link: `/admin/quotes?quote=${quote.id}` },
    });
    expect(notification).not.toBeNull();
  } finally {
    await prisma.$disconnect();
  }
});

test("ошибка связи при отправке сохраняет заполненную форму", async ({ page }) => {
  await page.goto("/elektromontazh");
  await page.getByLabel("Компания").fill("Тест связи");
  await page.getByLabel("Контактное лицо").fill("Тестовый клиент");
  await page.getByLabel("Телефон").fill("+7 700 000 00 00");
  await page.getByLabel("Что нужно").fill("Проверка сохранения формы при обрыве связи");
  await page.route("**/elektromontazh", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue()
  );
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Не удалось получить подтверждение"
  );
  await expect(page.getByLabel("Компания")).toHaveValue("Тест связи");
  await expect(page.getByText("Заявка отправлена")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Отправить заявку" })).toBeEnabled();
});

test.describe("Защита маршрутов", () => {
  test("админка редиректит неавторизованного на логин", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("кабинет редиректит неавторизованного на логин", async ({ page }) => {
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login/);
  });
});

test("страница группы товаров: позиции каталога, расшифровка и 404 для неизвестной", async ({
  page,
}) => {
  await page.goto("/produkciya");
  const first = page.getByRole("main").locator('a[href^="/produkciya/"]').last();
  const href = await first.getAttribute("href");
  await first.click();
  await expect(page).toHaveURL((url) => url.pathname === href);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("main").locator('a[href^="/catalog/"]').first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Частые вопросы" })).toBeVisible();
  for (const missing of [
    "/produkciya/net-takoy",
    "/catalog/12345",
    "/catalog/net-takogo-tovara",
    "/blog/net-takoy",
  ])
    expect((await page.request.get(missing)).status()).toBe(404);
  // An unknown product URL whose words are in the catalog leads to a search for them.
  const gone = await page.request.get("/catalog/kabel-avvg-9-9", { maxRedirects: 0 });
  expect([301, 308]).toContain(gone.status());
  expect(gone.headers()["location"]).toContain("/catalog?q=kabel+avvg");
});

test("товар без цены: запрос цены по одному телефону с карточки", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const prisma = new PrismaClient();
  try {
    const template = await prisma.product.findFirstOrThrow({
      where: { published: true },
      select: { categoryId: true, brandId: true },
    });
    const id = crypto.randomUUID();
    const product = await prisma.product.create({
      data: {
        ...template,
        slug: `no-price-${id}`,
        sku: `NP-${id}`,
        title: "Тест товара с нулевой ценой",
        unit: "шт",
        prices: { create: { kind: "BASE", amount: 0, minQty: 1, validFrom: new Date(0) } },
      },
    });
    await page.goto(`/catalog/${product.slug}`);
    await expect(page.locator("#purchase")).toContainText("по запросу");
    await expect(page.locator("#purchase")).not.toContainText("0 ₸");
    await page.getByRole("link", { name: "Узнать цену" }).click();
    const form = page.getByRole("form", { name: "Быстрый запрос цены" });
    await form.getByLabel("Телефон для ответа с ценой").fill("+7 700 000 00 00");
    await form.getByRole("button", { name: "Узнать цену" }).click();
    await expect(page.getByText("Запрос отправлен")).toBeVisible();
    const quote = await prisma.quote.findFirstOrThrow({
      where: { sourcePath: `/catalog/${product.slug}` },
      include: { items: true },
    });
    expect(quote.items).toMatchObject([{ productId: product.id, qty: 1, amountTiyn: null }]);
  } finally {
    await prisma.$disconnect();
  }
});

test("выбранное количество передаётся в корзину, КП и WhatsApp на телефоне", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const prisma = new PrismaClient();
  const company = `Тест количества ${crypto.randomUUID()}`;
  try {
    const template = await prisma.product.findFirstOrThrow({
      where: { published: true },
      select: { categoryId: true, brandId: true },
    });
    const fixtureId = crypto.randomUUID();
    const product = await prisma.product.create({
      data: {
        ...template,
        slug: `quantity-test-${fixtureId}`,
        sku: `TEST-${fixtureId}`,
        title: "Тест расчёта количества",
        unit: "м",
        description: " \n\n ",
        values: {
          create: {
            valueNumber: 16,
            attribute: {
              create: {
                key: `test-current-${fixtureId}`,
                name: "Проверочный ток",
                type: "NUMBER",
                unit: "А",
                filterable: false,
              },
            },
          },
        },
        images: {
          create: [
            { url: null, order: 0 },
            { url: "", order: 1 },
            { url: "/icon.svg", order: 2 },
          ],
        },
        prices: {
          create: [
            { kind: "BASE", amount: 123400, minQty: 1, validFrom: new Date(0) },
            { kind: "WHOLESALE", amount: 10000, minQty: 100, validFrom: new Date(0) },
          ],
        },
      },
    });
    await page.goto(`/catalog?q=${product.sku}&pmin=1200&pmax=1300`);
    await expect(
      page.getByRole("link", { name: product.title, exact: true }).first()
    ).toBeVisible();
    await expect(page.getByRole("img", { name: product.title, exact: true })).toHaveAttribute(
      "src",
      // next/image rewrites src to its absolute form when the image has an error handler.
      /^(https?:\/\/[^/]+)?\/icon\.svg$/
    );
    await page.goto(`/catalog/${product.slug}`);
    await expect(page.getByRole("main").locator("#specs")).toContainText("Проверочный ток");
    await expect(page.getByRole("main").locator("#specs")).toContainText("16 А");
    // An empty description / no documents: the sections are omitted, not shown as "пока не…";
    // the "Запросить документы" action stays.
    await expect(page.getByRole("main").locator("#description")).toHaveCount(0);
    await expect(page.locator("#documents")).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText("пока не");
    for (const [button, message] of [
      [
        "Запросить документы",
        `Прошу уточнить наличие паспорта, сертификатов и инструкций для «${product.title}», артикул ${product.sku}, и предоставить доступные документы на предлагаемую модель.`,
      ],
      [
        "Запросить фото и маркировку",
        `Прошу предоставить фото товара и маркировки на «${product.title}», артикул ${product.sku}, и уточнить соответствие предлагаемой модели заказу.`,
      ],
    ]) {
      await page.getByRole("button", { name: button, exact: true }).click();
      await expect(page.getByRole("dialog").getByLabel("Что нужно", { exact: true })).toHaveValue(
        message
      );
      await page.getByRole("dialog").getByRole("button", { name: "Закрыть", exact: true }).click();
    }
    const actions = page.getByRole("group", { name: "Заказать товар" });
    await actions
      .getByRole("textbox", { name: `Количество, ${product.unit}`, exact: true })
      .fill("37");
    // Clicking the action itself must commit the typed quantity; no extra blur in the test.
    await actions.getByRole("button", { name: "Добавить в корзину", exact: true }).click();
    const total = 1234 * 37;
    await expect(actions.getByRole("status", { name: "Расчёт стоимости" })).toContainText(
      `${new Intl.NumberFormat("ru-RU").format(total)} ₸`
    );
    await expect(
      page
        .getByRole("navigation", { name: "Условия покупки" })
        .getByRole("link", { name: "Доставка и самовывоз" })
    ).toHaveAttribute("href", "/dostavka");
    const whatsapp = await actions
      .getByRole("link", { name: "Написать в WhatsApp" })
      .getAttribute("href");
    expect(new URL(whatsapp!).searchParams.get("text")).toContain(`количество: 37 ${product.unit}`);
    await actions.getByRole("button", { name: "Получить КП", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(`× 37 ${product.unit}`);
    await dialog.getByLabel("Компания").fill(company);
    await dialog.getByLabel("Контактное лицо").fill("Тестовый клиент");
    await dialog.getByLabel("Телефон").fill("+7 700 000 00 00");
    await dialog.getByRole("button", { name: "Отправить заявку" }).click();
    await expect(dialog.getByText("Заявка отправлена")).toBeVisible();
    const quote = await prisma.quote.findFirstOrThrow({
      where: { company },
      include: { items: true },
    });
    expect(quote.items).toHaveLength(1);
    expect(quote.items[0].productId).toBe(product.id);
    expect(quote.items[0].qty).toBe(37);
    expect(quote.utmSource).toBeNull();
    expect(quote.utmMedium).toBeNull();
    expect(quote.utmCampaign).toBeNull();
    await page.goto("/cart");
    await expect(
      page.getByRole("textbox", { name: `Количество, ${product.unit}`, exact: true })
    ).toHaveValue("37");
    const cartCompany = `${company} корзина`;
    await page.getByLabel("Компания", { exact: true }).fill(cartCompany);
    await page.getByLabel("Контактное лицо", { exact: true }).fill("Тест корзины");
    await page.getByLabel("Телефон", { exact: true }).fill("+7 700 000 00 00");
    await page.getByRole("button", { name: "Отправить заявку", exact: true }).click();
    await expect(page.getByText("Заявка отправлена", { exact: true })).toBeVisible();
    const cartQuote = await prisma.quote.findFirstOrThrow({
      where: { company: cartCompany },
      include: { items: true },
    });
    expect(cartQuote.sourcePath).toBe("/cart");
    expect(cartQuote.items).toHaveLength(1);
    expect(cartQuote.items[0]).toMatchObject({
      productId: product.id,
      qty: 37,
      amountTiyn: 123400,
    });
    expect(
      await prisma.notification.count({
        where: { type: "quote.created", link: `/admin/quotes?quote=${cartQuote.id}` },
      })
    ).toBe(1);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("aimag-cart-v1"))).toBe("[]");
  } finally {
    await prisma.$disconnect();
  }
});

test("заполнение товара из списка сохраняет выбранный товар и фильтры", async ({ page }) => {
  const prisma = new PrismaClient();
  const suffix = crypto.randomUUID();
  const email = `quality-${suffix}@example.test`;
  const password = crypto.randomUUID();
  const { hash } = await import("bcryptjs");
  try {
    await prisma.user.create({
      data: { email, passwordHash: await hash(password, 10), role: "ADMIN" },
    });
    const template = await prisma.product.findFirstOrThrow({
      select: { categoryId: true, brandId: true },
    });
    const product = await prisma.product.create({
      data: {
        ...template,
        title: `Тест заполнения ${suffix}`,
        sku: `QUALITY-${suffix}`,
        slug: `quality-${suffix}`,
      },
    });
    await page.goto("/login?callbackUrl=/admin/products");
    await page.getByLabel("E-mail", { exact: true }).fill(email);
    await page.getByLabel("Пароль", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Войти", exact: true }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/admin/products");
    const searchEvents = ["suggestion", "search", "search_filtered", "search_submitted"];
    await prisma.searchLog.createMany({
      data: searchEvents.map((kind) => ({
        query: `${suffix}-${kind}`,
        kind,
        resultCount: 0,
      })),
    });
    await page.goto("/admin");
    await expect(page.getByText(`${suffix}-suggestion`, { exact: true })).toHaveCount(0);
    await expect(page.getByText(`${suffix}-search`, { exact: true })).toHaveCount(0);
    await expect(page.getByText(`${suffix}-search_filtered`, { exact: true })).toHaveCount(1);
    await expect(page.getByText(`${suffix}-search_submitted`, { exact: true })).toHaveCount(2);
    await expect(
      page.getByRole("link", { name: `${suffix}-search_submitted`, exact: true })
    ).toHaveAttribute("href", `/catalog?q=${suffix}-search_submitted`);
    await page.goto(`/admin/products?quality=no-description&q=${product.sku}`);
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText(product.sku);
    await rows.getByRole("button", { name: "Добавить фото", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Товар", { exact: true })).toHaveValue(product.id);
    await dialog.getByLabel("Фото", { exact: true }).fill("https://example.test/product.png");
    await dialog.getByRole("button", { name: "Добавить", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(rows.getByRole("button", { name: "Добавить фото", exact: true })).toHaveCount(0);
    expect(await prisma.productImage.count({ where: { productId: product.id } })).toBe(1);
    await rows.getByRole("button", { name: "Добавить характеристики", exact: true }).click();
    await expect(dialog.getByLabel("Товар", { exact: true })).toHaveValue(product.id);
    await dialog.getByRole("button", { name: "Отмена", exact: true }).click();
    await rows.getByRole("button", { name: "Добавить описание", exact: true }).click();
    await expect(dialog).toContainText("Редактировать товар");
    await dialog.getByRole("button", { name: "Отмена", exact: true }).click();

    const warehouse = await prisma.warehouse.create({
      data: { code: `TEST-${suffix}`, name: "Проверка складских цен", city: "Тест" },
    });
    await prisma.stock.create({
      data: { warehouseId: warehouse.id, productId: product.id, quantity: 42 },
    });
    const wholesale = await prisma.price.create({
      data: { productId: product.id, kind: "WHOLESALE", amount: 50000, minQty: 100 },
    });
    await page.goto(`/admin/warehouses/${warehouse.id}`);
    const stockRow = page.locator("tbody tr").filter({ hasText: product.sku });
    await stockRow.getByRole("button", { name: "Добавить цену", exact: true }).click();
    await expect(dialog.getByLabel("Товар", { exact: true })).toHaveValue(product.id);
    await dialog.getByLabel("Цена, ₸", { exact: true }).fill("1250.50");
    await dialog.getByRole("button", { name: "Создать", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    const basePriceButton = stockRow.getByRole("button", { name: /^Изменить цену: Базовая,/ });
    await expect(basePriceButton).toContainText("1 250,5".replace(" ", "\u00a0"));
    await basePriceButton.click();
    await dialog.getByLabel("Цена, ₸", { exact: true }).fill("875.25");
    await dialog.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(basePriceButton).toContainText("875,25");
    await page.reload();
    await expect(basePriceButton).toContainText("875,25");
    const basePrices = await prisma.price.findMany({
      where: { productId: product.id, kind: "BASE" },
    });
    expect(basePrices).toHaveLength(1);
    expect(basePrices[0]).toMatchObject({ amount: 87525, minQty: 1 });
    expect(await prisma.price.findUniqueOrThrow({ where: { id: wholesale.id } })).toMatchObject({
      amount: 50000,
      minQty: 100,
      kind: "WHOLESALE",
    });
    expect(
      await prisma.stock.findUniqueOrThrow({
        where: { productId_warehouseId: { productId: product.id, warehouseId: warehouse.id } },
      })
    ).toMatchObject({ quantity: 42 });
  } finally {
    // The panel shows only the top queries: rows left behind would crowd out the next run.
    await prisma.searchLog.deleteMany({ where: { query: { startsWith: suffix } } });
    await prisma.$disconnect();
  }
});

test("корзина восстанавливает корректные позиции и не показывает нулевой итог для цены по запросу", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "aimag-cart-v1",
      JSON.stringify([
        { broken: true },
        {
          productId: "cart-recovery-test",
          slug: "cart-recovery-test",
          sku: "RECOVERY",
          title: "Товар по запросу",
          unit: "шт",
          priceTenge: null,
          qty: 2,
        },
      ])
    );
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "aimag-cart-v1") throw new DOMException("Storage full", "QuotaExceededError");
      originalSetItem.call(this, key, value);
    };
  });
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: "Товар по запросу", exact: true })).toBeVisible();
  const summary = page.getByRole("status", { name: "Итог корзины" });
  await expect(summary).toContainText("Стоимость по запросу");
  await expect(summary).not.toContainText("0 ₸");
  const quantity = page.getByRole("textbox", { name: "Количество, шт", exact: true });
  await expect(quantity).toHaveValue("2");
  await page.getByRole("button", { name: "Увеличить количество", exact: true }).click();
  await expect(quantity).toHaveValue("3");
  await expect(summary).toContainText("Стоимость по запросу");
});

test("пустой поиск сохраняет запрос при снятии фильтров и переносит его в заявку", async ({
  page,
}) => {
  const query = `НетТакогоАртикула-${crypto.randomUUID()}`;
  const prisma = new PrismaClient();
  try {
    await page.goto(`/catalog?q=${encodeURIComponent(query)}&stock=1`);
    await expect
      .poll(() =>
        prisma.searchLog.count({ where: { query, kind: "search_filtered", resultCount: 0 } })
      )
      .toBe(1);
    await page
      .getByRole("button", { name: "Убрать фильтры, оставить запрос", exact: true })
      .click();
    await expect(page).toHaveURL(
      (url) => url.searchParams.get("q") === query && !url.searchParams.has("stock")
    );
    await expect(
      page.getByRole("heading", { name: `По запросу «${query}» ничего не найдено`, exact: true })
    ).toBeVisible();
    // The spec request form is inline, with the query already in the message.
    const spec = page.getByRole("region", { name: "Пришлите спецификацию" });
    await expect(spec.getByLabel("Что нужно", { exact: true })).toHaveValue(
      `Не нашёл в каталоге: «${query}». Прошу подобрать позицию или аналог.`
    );
    await expect
      .poll(() =>
        prisma.searchLog.count({ where: { query, kind: "search_submitted", resultCount: 0 } })
      )
      .toBe(1);
  } finally {
    await prisma.$disconnect();
  }
});

test("ошибки состава корзины видны, а открытая форма имеет собственные подписи полей", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "aimag-cart-v1",
      JSON.stringify([
        {
          productId: "validation-test",
          slug: "validation-test",
          sku: "VALIDATION",
          title: "Тест лимита количества",
          unit: "шт",
          priceTenge: null,
          qty: 1_000_001,
        },
      ])
    );
  });
  await page.goto("/cart");
  await page.getByLabel("Компания", { exact: true }).fill("Тест проверки");
  await page.getByLabel("Контактное лицо", { exact: true }).fill("Покупатель");
  await page.getByLabel("Телефон", { exact: true }).fill("+7 700 000 00 00");
  const title = page.getByLabel("Название проекта (необязательно)", { exact: true });
  await title.fill("а".repeat(161));
  await page.getByRole("button", { name: "Отправить заявку", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Проверьте состав заявки" })
  ).toBeVisible();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByText("Название проекта — не более 160 символов", { exact: true })
  ).toBeVisible();
  const cartCompanyId = await page.getByLabel("Компания", { exact: true }).getAttribute("id");
  await page.getByRole("banner").getByRole("button", { name: "Получить КП", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const dialogCompany = dialog.getByLabel("Компания", { exact: true });
  await dialogCompany.fill("Отдельная заявка");
  expect(await dialogCompany.getAttribute("id")).not.toBe(cartCompanyId);
  await expect(dialogCompany).toHaveValue("Отдельная заявка");
});
