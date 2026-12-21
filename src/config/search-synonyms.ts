/**
 * Default search synonym groups. Every phrase inside a group is treated as
 * an alternative for every other one: a query containing any of them also
 * finds products named with the others (ranked below a literal match).
 *
 * This list is only the starting point: on first use it is copied into the
 * SearchSynonym table, and from then on it is edited in the admin panel
 * (Админка → Поиск → Синонимы) without a code change. Editing this file
 * later does NOT overwrite groups already stored in the database.
 */
export const DEFAULT_SYNONYM_GROUPS: string[][] = [
  [
    "автомат",
    "автоматический выключатель",
    "выключатель автоматический",
    "ав",
    "ва47",
    "ва",
    "авт выкл",
    "mcb",
  ],
  [
    "узо",
    "вд",
    "авт узо",
    "выключатель дифференциальный",
    "устройство защитного отключения",
    "rcd",
  ],
  [
    "дифавтомат",
    "диф",
    "дифференциальный автомат",
    "ад12",
    "ад14",
    "авдт",
    "rcbo",
    "автомат с узо",
  ],
  ["пускатель", "магнитный пускатель", "контактор", "пмл", "кми", "cjx2"],
  ["рубильник", "выключатель разъединитель", "вр", "рпс", "ре19"],
  ["самонесущий провод", "сип"],
  [
    "термоусадка",
    "термоусадочная трубка",
    "термоусаживаемая трубка",
    "муфта термоусаживаемая",
    "тут",
  ],
  ["изолятор", "шф", "шс", "иос", "ипу"],
  ["опн", "ограничитель перенапряжений", "ограничитель перенапряжения"],
  ["щиток", "щит", "щрн", "щрв", "бокс", "корпус"],
  ["кабель медный", "ввг", "ввгнг", "кг", "пвс"],
  ["кабель алюминиевый", "аввг", "апвббшв"],
];
