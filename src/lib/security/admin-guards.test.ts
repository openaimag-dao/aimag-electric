import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { isWipingPrismaCommand, wipeProblem } from "../../../prisma/seed-guard";

const SRC = path.resolve(__dirname, "../..");

function files(dir: string, match: RegExp): string[] {
  return readdirSync(path.join(SRC, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => match.test(f))
    .map((f) => path.join(dir, f));
}

/**
 * Every exported function of a "use server" file is a public HTTP endpoint,
 * whether or not a button calls it. This keeps a new one from shipping
 * without a permission check as its very first step.
 */
describe("админские Server Actions", () => {
  const actions = files("server/actions/admin", /\.ts$/).flatMap((file) => {
    const source = readFileSync(path.join(SRC, file), "utf8");
    if (!source.startsWith('"use server"')) return [];
    return source
      .split(/^export async function /m)
      .slice(1)
      .map((code) => ({
        name: `${path.basename(file)} → ${code.match(/^\w+/)![0]}`,
        // Nothing may be awaited — no query, no parsing of a file — before the check.
        firstAwait: code.match(/\bawait\s+([\w.]+)/)?.[1],
      }));
  });

  it("найдены", () => expect(actions.length).toBeGreaterThan(50));
  it.each(actions)("$name начинается с проверки прав", ({ firstAwait }) => {
    expect(firstAwait).toMatch(/^require(Staff|Admin)$/);
  });
});

describe("страницы админки", () => {
  it.each(files("app/admin", /page\.tsx$/))("%s сама проверяет права", (file) => {
    const source = readFileSync(path.join(SRC, file), "utf8");
    const body = source.slice(source.indexOf("export default async function"));
    expect(body.slice(body.search(/\{\n/) + 2).trimStart()).toMatch(
      /^(const actor = )?await requireStaffPage\(\);/
    );
  });
});

describe("защита от очистки базы", () => {
  const url = (host: string) => ({ DATABASE_URL: `postgresql://u:p@${host}:5432/x` });
  it("разрешает только базу на этой машине", () => {
    expect(wipeProblem(url("localhost"))).toBeNull();
    expect(wipeProblem(url("db"))).toBeNull();
    for (const host of ["aws-1-eu-west-3.pooler.supabase.com", "ep-x.neon.tech", "10.0.0.5"]) {
      expect(wipeProblem(url(host)), host).toBeTruthy();
    }
    expect(wipeProblem({})).toBeTruthy();
  });
  it("исключение действует только для точно названной базы и никогда на Vercel", () => {
    const env = { ...url("test.example.com"), ALLOW_WIPE_DATABASE_HOST: "test.example.com" };
    expect(wipeProblem(env)).toBeNull();
    expect(wipeProblem({ ...env, ...url("prod.example.com") })).toBeTruthy();
    expect(wipeProblem({ ...env, VERCEL_ENV: "production" })).toBeTruthy();
  });
  it("узнаёт команды Prisma, стирающие данные", () => {
    const run = (cmd: string) => isWipingPrismaCommand(["node", "prisma", ...cmd.split(" ")]);
    expect(run("migrate reset --force")).toBe(true);
    expect(run("db push --force-reset")).toBe(true);
    expect(run("migrate deploy")).toBe(false);
    expect(run("db push --skip-generate")).toBe(false);
  });
});
