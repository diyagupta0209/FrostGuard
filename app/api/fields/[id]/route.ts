import { applyPatch } from "@/lib/fields";
import { rejectCrossSite } from "@/lib/same-origin";
import { updateFields } from "@/lib/store";
import type { Field } from "@/lib/types";

type FieldContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: FieldContext) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The update could not be read." }, { status: 400 });
  }

  let missing = false;
  let error: string | null = null;
  let saved: Field | null = null;
  await updateFields((current) => {
    const existing = current.find((field) => field.id === id);
    if (!existing) {
      missing = true;
      return current;
    }
    const updated = applyPatch(existing, body);
    if ("error" in updated) {
      error = updated.error;
      return current;
    }
    saved = updated;
    return current.map((field) => (field.id === id ? updated : field));
  });

  if (missing) return Response.json({ error: "That field is gone." }, { status: 404 });
  if (error) return Response.json({ error }, { status: 400 });
  return Response.json({ field: saved });
}

export async function DELETE(request: Request, ctx: FieldContext) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const { id } = await ctx.params;
  let found = false;
  await updateFields((fields) => {
    found = fields.some((field) => field.id === id);
    return fields.filter((field) => field.id !== id);
  });
  if (!found) return Response.json({ error: "That field is gone." }, { status: 404 });
  return Response.json({ ok: true });
}
