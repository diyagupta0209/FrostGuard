import { SEED_FIELDS, parseField } from "@/lib/fields";
import { rejectCrossSite } from "@/lib/same-origin";
import { readFields, updateFields } from "@/lib/store";

export async function GET() {
  const fields = await readFields();
  return Response.json({ fields });
}

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The field could not be read." }, { status: 400 });
  }
  if (body && typeof body === "object" && (body as { reset?: unknown }).reset === true) {
    const fields = await updateFields(() => SEED_FIELDS);
    return Response.json({ fields });
  }
  const field = parseField(body, crypto.randomUUID());
  if ("error" in field) return Response.json(field, { status: 400 });
  await updateFields((fields) => [...fields, field]);
  return Response.json({ field }, { status: 201 });
}
