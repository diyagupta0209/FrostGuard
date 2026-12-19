"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FieldCard } from "@/components/field-card";
import { FieldDialog } from "@/components/field-dialog";
import { HourChart } from "@/components/hour-chart";
import { Button } from "@/components/ui/button";
import { emailDraft, planCopy } from "@/lib/plan";
import { scoreField } from "@/lib/risk";
import { scenarioHours } from "@/lib/scenario";
import type { Field, HourPoint, Lang, Score, SkyMode, Soil } from "@/lib/types";

const MODES: { id: SkyMode; label: string }[] = [
  { id: "radiative", label: "Saved frost night" },
  { id: "windy", label: "Windy cold" },
  { id: "live", label: "Live sky" },
];

const BAND_RANK = { Act: 0, Watch: 1, Clear: 2 };

export function Dashboard() {
  const [fields, setFields] = useState<Field[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<SkyMode>("radiative");
  const [lang, setLang] = useState<Lang>("en");
  const [selectedId, setSelectedId] = useState("samrala-potato");
  const [liveHours, setLiveHours] = useState<Record<string, HourPoint[]>>({});
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [dialogField, setDialogField] = useState<Field | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadFields = useCallback(async () => {
    setLoadError(null);
    try {
      const response = await fetch("/api/fields");
      const body = (await response.json()) as { fields?: Field[]; error?: string };
      if (!response.ok || !body.fields) {
        setLoadError(body.error ?? "Fields could not be loaded.");
        return;
      }
      setFields(body.fields);
    } catch {
      setLoadError("Fields could not be loaded.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadFields();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadFields]);

  const placeKey = (fields ?? []).map((field) => coordKey(field)).sort().join("|");

  useEffect(() => {
    if (mode !== "live" || !placeKey) return;
    const keys = placeKey.split("|");
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLiveLoading(true);
      setLiveHours({});
      setLiveError(null);
      void Promise.all(
        keys.map(async (key) => {
          const [lat, lon] = key.split(",");
          const response = await fetch(`/api/forecast?lat=${lat}&lon=${lon}`, { signal: controller.signal });
          const body = (await response.json()) as { hours?: HourPoint[]; error?: string };
          if (!response.ok || !body.hours) throw new Error(body.error ?? "Forecast failed.");
          return [key, body.hours] as const;
        }),
      )
        .then((pairs) => {
          if (controller.signal.aborted) return;
          setLiveHours(Object.fromEntries(pairs));
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setLiveError(error instanceof Error ? error.message : "The live forecast could not be reached.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLiveLoading(false);
        });
    }, 0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [mode, placeKey]);

  const scored = useMemo(() => {
    if (!fields) return [];
    return fields.map((field) => ({ field, score: scoreFor(field, mode, liveHours) }));
  }, [fields, mode, liveHours]);

  const ready = (mode === "live" && (liveLoading || liveError) ? [] : scored).filter((item): item is { field: Field; score: Score } => item.score !== null);
  const ranked = [...ready].sort((a, b) => BAND_RANK[a.score.band] - BAND_RANK[b.score.band] || b.score.lossInr - a.score.lossInr);
  const selected = ranked.find((item) => item.field.id === selectedId) ?? ranked[0] ?? null;
  const heroCopy = selected ? planCopy(selected.field, selected.score, lang) : null;
  const drafts = selected
    ? {
        en: emailDraft(selected.field, selected.score, "en"),
        hi: emailDraft(selected.field, selected.score, "hi"),
      }
    : { en: null, hi: null };

  async function patchField(id: string, patch: Partial<Field>) {
    if (!fields) return;
    setActionError(null);
    setPendingId(id);
    const previous = fields;
    setFields(fields.map((field) => (field.id === id ? { ...field, ...patch } : field)));
    try {
    const response = await fetch(`/api/fields/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; field?: Field } | null;
    if (!response.ok || !body?.field) {
      setFields(previous);
      setActionError(body?.error ?? "The field could not be updated.");
    } else {
      setFields((current) => current?.map((field) => (field.id === id ? body.field! : field)) ?? current);
    }
    } catch {
      setFields(previous);
      setActionError("Network error. The field was not updated.");
    } finally { setPendingId(null); }
  }

  async function removeField(id: string) {
    setActionError(null);
    setPendingId(id);
    try {
    const response = await fetch(`/api/fields/${id}`, { method: "DELETE" });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) setActionError(body?.error ?? "The field could not be removed.");
    else setFields((current) => current?.filter((field) => field.id !== id) ?? current);
    } catch { setActionError("Network error. The field could not be removed."); }
    finally { setPendingId(null); }
  }

  async function restore() {
    setActionError(null);
    try {
    const response = await fetch("/api/fields", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reset: true }),
    });
    const body = (await response.json().catch(() => null)) as { fields?: Field[]; error?: string } | null;
    if (!response.ok || !body?.fields) {
      setActionError(body?.error ?? "The demo fields could not be restored.");
      return;
    }
    setFields(body.fields);
    setSelectedId("samrala-potato");
    setMode("radiative");
    } catch { setActionError("Network error. Demo fields could not be restored."); }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 md:px-6 md:py-10">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <Mark />
            <p className="text-sm font-medium tracking-[0.16em] text-muted-foreground uppercase">FrostGuard</p>
          </div>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-[1.05] text-balance md:text-5xl">
            Tonight, for this field.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
            A station forecast says the air will be cold. This screen says whether this crop, at this stage, in this hollow, loses money before morning.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {MODES.map((item) => (
              <Button key={item.id} size="sm" variant={mode === item.id ? "default" : "outline"} onClick={() => setMode(item.id)}>
                {item.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={lang === "en" ? "secondary" : "outline"} onClick={() => setLang("en")}>
              English plan
            </Button>
            <Button size="sm" variant={lang === "hi" ? "secondary" : "outline"} onClick={() => setLang("hi")}>
              हिन्दी योजना
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setDialogField(null); setDialogOpen(true); }}>
              Add a field
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void restore()}>
              Restore demo
            </Button>
          </div>
        </div>
      </header>

      <SkyBanner mode={mode} loading={liveLoading} error={liveError} onSaved={() => setMode("radiative")} />
      {loadError ? (
        <Notice>
          {loadError}{" "}
          <button className="underline" onClick={() => void loadFields()}>
            Try again
          </button>
        </Notice>
      ) : null}
      {actionError ? <Notice>{actionError}</Notice> : null}

      {fields === null && !loadError ? <LoadingFields /> : null}

      {fields && fields.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card px-5 py-10 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">No fields yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add a potato, wheat, mustard, or tomato field, or bring back the Samrala pair: a frost pocket and a ridge under the same sky.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button onClick={() => { setDialogField(null); setDialogOpen(true); }}>Add a field</Button>
            <Button variant="outline" onClick={() => void restore()}>Restore demo</Button>
          </div>
        </section>
      ) : null}

      {selected && heroCopy ? (
        <section className="space-y-3" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            {mode === "live" ? "Coming night" : "Same night"}. {ranked.map((item) => `${item.field.name} ${item.score.band}`).join(" · ")}
          </p>
          <p className="max-w-3xl font-[family-name:var(--font-display)] text-3xl leading-tight text-balance md:text-4xl" lang={lang === "hi" ? "hi" : "en"}>
            {heroCopy.sentence}
          </p>
        </section>
      ) : null}

      {ready.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {ranked.map(({ field, score }) => (
            <FieldCard
              key={field.id}
              field={field}
              score={score}
              lang={lang}
              selected={selected?.field.id === field.id}
              pending={pendingId === field.id}
              onSelect={() => setSelectedId(field.id)}
              onSoil={(soil: Soil) => void patchField(field.id, { soil })}
              onEdit={() => {
                setDialogField(field);
                setDialogOpen(true);
              }}
              onRemove={() => void removeField(field.id)}
            />
          ))}
        </div>
      ) : null}

      {mode === "live" && liveLoading && ready.length === 0 && fields && fields.length > 0 ? (
        <p className="text-sm text-muted-foreground">Fetching the coming night from Open-Meteo…</p>
      ) : null}

      {selected ? (
        <section className="grid gap-6 rounded-xl border border-border bg-card p-4 md:p-6 lg:grid-cols-[1.4fr_0.8fr]">
          <HourChart
            score={selected.score}
            title={`Canopy on ${selected.field.name}`}
          />
          <EmailPanel
            fieldName={selected.field.name}
            band={selected.score.band}
            english={drafts.en}
            hindi={drafts.hi}
          />
        </section>
      ) : null}

      <footer className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        Canopy temperature is the station air, adjusted for a frost pocket, flat ground, or a ridge, plus 0.8°C if the soil was irrigated yesterday. Act means two or more hours at or below that crop and stage. Rupees are illustrative scenario estimates using unvalidated damage coefficients and a locked demo mandi price, not predicted actual losses. The saved night is 8 January, 6 PM to 8 AM IST, not the live sky. Live hours come from Open-Meteo. The Hindi plan is filled from those numbers. It does not invent the band.
      </footer>

      <FieldDialog
        open={dialogOpen}
        field={dialogField}
        onOpenChange={setDialogOpen}
        onSaved={(field) => {
          setFields((current) => {
            if (!current) return [field];
            const exists = current.some((item) => item.id === field.id);
            return exists ? current.map((item) => (item.id === field.id ? field : item)) : [...current, field];
          });
          setSelectedId(field.id);
        }}
      />
    </div>
  );
}

function scoreFor(field: Field, mode: SkyMode, liveHours: Record<string, HourPoint[]>): Score | null {
  if (mode === "radiative") return scoreField(field, scenarioHours("radiative"));
  if (mode === "windy") return scoreField(field, scenarioHours("windy"));
  const hours = liveHours[coordKey(field)];
  if (!hours?.length) return null;
  try { return scoreField(field, hours); } catch { return null; }
}

function coordKey(field: Field): string {
  return `${field.lat.toFixed(3)},${field.lon.toFixed(3)}`;
}

function SkyBanner({
  mode,
  loading,
  error,
  onSaved,
}: {
  mode: SkyMode;
  loading: boolean;
  error: string | null;
  onSaved: () => void;
}) {
  if (mode === "radiative") {
    return (
      <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
        Showing a saved radiative frost, 8 January, clear and almost still. This is not the live sky.
      </p>
    );
  }
  if (mode === "windy") {
    return (
      <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
        Same air temperatures as the saved night, with wind at 5.5 m/s and a cloudy sky. Covers do less. The ridge wheat drops to Clear.
      </p>
    );
  }
  if (error) {
    return (
      <Notice>
        {error}{" "}
        <button className="underline" onClick={onSaved}>
          Use the saved night
        </button>
      </Notice>
    );
  }
  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
      {loading ? "Reading Open-Meteo for the coming night, 6 PM to 8 AM IST." : "Live Open-Meteo hours for the coming night, 6 PM to 8 AM IST. A mild night will say Clear. That is the point."}
    </p>
  );
}

function EmailPanel({
  fieldName,
  band,
  english,
  hindi,
}: {
  fieldName: string;
  band: Score["band"];
  english: { subject: string; body: string } | null;
  hindi: { subject: string; body: string } | null;
}) {
  if (!english || !hindi) {
    return (
      <div className="space-y-2">
        <h2 className="text-sm font-medium">Mail</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          No mail for {fieldName}. FrostGuard writes only when a field turns to Act, and only while there is still time to irrigate. {band === "Watch" ? "Watch means check the 8 PM update, not spend money tonight." : "This field stays clear."}
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-medium">Mail, if this band is new</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Preview only. It would go once, around 7:30 PM, not at 2 AM.
        </p>
      </div>
      <Mail lang="en" subject={english.subject} body={english.body} />
      <Mail lang="hi" subject={hindi.subject} body={hindi.body} />
    </div>
  );
}

function Mail({ lang, subject, body }: { lang: "en" | "hi"; subject: string; body: string }) {
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-3" lang={lang}>
      <p className="text-xs text-muted-foreground">{lang === "hi" ? "हिन्दी" : "English"}</p>
      <p className="mt-1 text-sm font-medium">{subject}</p>
      <pre className="mt-2 font-sans text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">{body}</pre>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{children}</p>;
}

function LoadingFields() {
  return (
    <div className="grid gap-4 lg:grid-cols-2" aria-hidden>
      <div className="h-72 animate-pulse rounded-xl bg-card" />
      <div className="h-72 animate-pulse rounded-xl bg-card" />
    </div>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M16 7v18M9 16h14M11.5 11.5l9 9M20.5 11.5l-9 9" className="stroke-primary-foreground" fill="none" strokeWidth="1.5" />
    </svg>
  );
}
