import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { SEED_FIELDS, parseField } from "./fields";
import type { Field } from "./types";

const filePath = path.join(process.cwd(), "data", "fields.json");

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function load(): Promise<Field[]> {
  await mkdir(path.dirname(filePath), { recursive: true });
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return persist(SEED_FIELDS);
    const fields = parsed.flatMap((item) => {
      if (!item || typeof item !== "object" || !("id" in item)) return [];
      const id = String((item as { id: unknown }).id);
      const field = parseField(item, id);
      return "error" in field ? [] : [field];
    });
    return fields;
  } catch {
    return persist(SEED_FIELDS);
  }
}

async function persist(fields: Field[]): Promise<Field[]> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(fields, null, 2)}\n`);
  return fields;
}

export function readFields(): Promise<Field[]> {
  return enqueue(load);
}

export function updateFields(mutate: (fields: Field[]) => Field[] | Promise<Field[]>): Promise<Field[]> {
  return enqueue(async () => {
    const current = await load();
    const next = await mutate(current);
    return persist(next);
  });
}
