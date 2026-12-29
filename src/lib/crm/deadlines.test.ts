import { describe, expect, it } from "vitest";

import {
  addWorkingHours,
  daysSince,
  endOfDate,
  movedProbability,
  replyDeadline,
} from "./deadlines";

/** Shymkent time. 28.12.2026 is a Monday. */
const at = (local: string) => new Date(`${local}:00+05:00`);

describe("срок по рабочим часам", () => {
  it.each([
    ["в течение дня", "2026-12-28T10:00", 4, "2026-12-28T14:00"],
    ["ровно до закрытия", "2026-12-28T14:00", 4, "2026-12-28T18:00"],
    ["переходит на завтра", "2026-12-28T16:00", 4, "2026-12-29T11:00"],
    ["заявка до открытия", "2026-12-28T03:00", 1, "2026-12-28T10:00"],
    ["заявка ночью", "2026-12-28T23:30", 1, "2026-12-29T10:00"],
    ["вечер пятницы → понедельник", "2027-01-08T17:00", 2, "2027-01-11T10:00"],
    ["воскресенье → понедельник", "2027-01-10T12:00", 9, "2027-01-11T18:00"],
    ["несколько дней", "2026-12-28T09:00", 45, "2027-01-01T18:00"],
  ])("%s", (_, from, hours, to) => {
    expect(addWorkingHours(at(from), hours)).toEqual(at(to));
  });

  it("без настройки — сутки, как раньше", () => {
    expect(replyDeadline(at("2027-01-08T17:00"), null)).toEqual(at("2027-01-09T17:00"));
  });
});

it("дата истекает в конце дня по времени Казахстана", () => {
  expect(endOfDate(new Date("2026-12-28"))).toEqual(at("2026-12-29T00:00"));
});

it("считает полные дни", () => {
  expect(daysSince(at("2026-12-28T10:00"), at("2026-12-30T09:00"))).toBe(1);
  expect(daysSince(at("2026-12-28T10:00"), at("2026-12-30T10:00"))).toBe(2);
});

describe("вероятность при смене стадии", () => {
  it("берётся из новой стадии, если менеджер её не менял", () => {
    expect(movedProbability(0, null, 40)).toBe(40);
    expect(movedProbability(20, 20, 40)).toBe(40);
  });
  it("не затирает своё значение менеджера", () => {
    expect(movedProbability(75, 20, 40)).toBe(75);
  });
  it("не меняется, если у стадии нет значения", () => {
    expect(movedProbability(20, 20, null)).toBe(20);
  });
});
