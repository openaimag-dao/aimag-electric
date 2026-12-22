import Link from "next/link";

export default function KazakhNotFound() {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-mono text-sm font-medium text-signal-700">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-primary">Бет табылмады</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Сілтеме ескірген болуы мүмкін. Мекенжайды тексеріңіз немесе басты бетке оралыңыз.
      </p>
      <Link
        href="/kk"
        className="mt-8 inline-flex rounded-md bg-signal px-5 py-2.5 text-sm font-semibold text-steel-950 hover:bg-signal-400"
      >
        Басты бетке
      </Link>
    </div>
  );
}
