/** Shown while the tables of migration 20261229000000 are missing. */
export function PricingNotReady() {
  return (
    <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      Раздел ещё не включён: в базе нет нужных таблиц. Примените миграцию
      20261229000000_price_history_and_costs — до этого сайт работает как раньше.
    </p>
  );
}
