export const blogTopics = [
  {
    id: "cables",
    title: "Кабели и провода",
    description: "Маркировка, сечения, муфты и данные для заказа кабельной линии.",
    catalog: { href: "/promyshlennye-kabeli", label: "Выбрать промышленный кабель" },
    slugs: [
      "komplektaciya-bronirovannoy-kabelnoy-linii",
      "kupit-sip-3-kazakhstan",
      "kupit-sip-4-kazakhstan",
      "kupit-vvgng-kazakhstan",
      "kupit-kabelnye-mufty-kazakhstan",
      "kak-vybrat-sechenie-kabelya",
      "sip-vs-golyj-provod",
      "stoimost-montazha-sip-iz-chego-skladyvaetsya",
      "vvg-vs-vvgng-ls",
      "kabelnye-mufty-kak-vybrat",
      "khranenie-i-uchet-kabelnoy-produktsii",
      "gofra-metallorukav-kabel-kanal",
    ],
  },
  {
    id: "equipment",
    title: "Оборудование и защита",
    description: "Изоляторы, трансформаторы, КТП и защитные аппараты для объекта.",
    catalog: { href: "/catalog", label: "Перейти в каталог оборудования" },
    slugs: [
      "kupit-izolyatory-kazakhstan",
      "kupit-silovoy-transformator-kazakhstan",
      "kupit-ktp-kazakhstan",
      "izolyatory-vl-shtyrevye-i-podvesnye",
      "prohodnye-i-opornye-izolyatory-rasshifrovka",
      "armatura-podvesnogo-izolyatora-girlyanda",
      "zazhimy-dlya-provodov-vl-kak-vybrat",
      "uzo-vs-difavtomat",
      "avtomaticheskie-vyklyuchateli-b-c-d",
      "kontaktor-ili-magnitnyy-puskatel",
      "kontaktor-cjx2-po-moshchnosti-dvigatelya",
      "opn-ogranichitel-perenapryazheniya",
      "dyubel-ili-anker-kak-vybrat",
      "mednaya-ili-alyuminievaya-shina",
      "pryamoe-ili-transformatornoe-podklyuchenie-schetchika",
      "kompensatsiya-reaktivnoy-moshchnosti-kondensatory",
      "svetosignalnaya-armatura-kak-vybrat",
      "dielektricheskie-perchatki-klassy-i-ispytaniya",
    ],
  },
  {
    id: "procurement",
    title: "Закупка и монтаж",
    description: "Подготовка спецификации и общего запроса на материалы и работы.",
    catalog: { href: "/elektromontazh", label: "Обсудить электромонтаж под ключ" },
    slugs: [
      "komplektaciya-obekta-elektromontazh-pod-klyuch",
      "zakupki-samruk-kazyna",
      "emal-pf-115-podgotovka-metalla-i-raskhod",
    ],
  },
];

export function findBlogTopic(slug: string) {
  return blogTopics.find((topic) => topic.slugs.includes(slug));
}
