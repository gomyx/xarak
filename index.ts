// xarak - percent base for measured quantities, in TypeScript
import { readFileSync } from "node:fs";

const NAME = "xarak";
const NOUN = "quantity";

export function splitUnits(text: string): string[] {
  return text.split("\n").map((line) => line.trim()).filter((line) => line !== "");
}

function parseQty(unit: string): { value: string; unit: string } | null {
  const m = /^([+-]?\d[\d_,]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*(.*)$/.exec(unit.trim());
  return m ? { value: m[1], unit: m[2] } : null;
}

export function checkPercentBase(unit: string, n: number, units: string[]): string | null {
  const q = parseQty(unit);
  return q && q.unit.trim() === "%" ? `${q.value}% has no stated base; write it as '${q.value}% of <base>'` : null;
}

export function checkUnitAbbrev(unit: string, n: number, units: string[]): string | null {
  const q = parseQty(unit);
  return q && q.unit.trim() === "m" ? "'m' can mean metre or minute; spell the unit out" : null;
}

export const RULES: [string, (unit: string, n: number, units: string[]) => string | null][] = [
  ["percent_base", checkPercentBase],
  ["unit_abbrev", checkUnitAbbrev],
];

const USAGE = "usage: xarak [options] <file | ->";

function readSource(path: string): string {
  return readFileSync(path === "-" ? 0 : path, "utf8");
}

export function run(args: string[]): number {
  const paths: string[] = [];
  for (const arg of args) {
    if (arg.startsWith("-") && arg !== "-") {
      console.error(`${NAME}: unknown option ${arg}`);
      return 2;
    }
    paths.push(arg);
  }
  if (paths.length !== 1) {
    console.error(USAGE);
    return 2;
  }
  let text: string;
  try {
    text = readSource(paths[0]);
  } catch (exc) {
    console.error(`${NAME}: cannot read ${paths[0]}: ${(exc as Error).message}`);
    return 2;
  }
  const units = splitUnits(text);
  let found = 0;
  units.forEach((unit, n) => {
    for (const [, check] of RULES) {
      const message = check(unit, n, units);
      if (message) {
        found++;
        console.log(`${NAME} [note] ${NOUN} #${n + 1}: ${message}`);
      }
    }
  });
  return found ? 1 : 0;
}

if (/[\\/]index\.ts$/.test(process.argv[1] ?? "")) {
  process.exitCode = run(process.argv.slice(2));
}
