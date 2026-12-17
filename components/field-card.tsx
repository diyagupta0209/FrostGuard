"use client";

import { useState } from "react";
import { CROP_INFO, SITING_INFO, stageInfo } from "@/lib/crops";
import { acres, celsius } from "@/lib/format";
import { planCopy } from "@/lib/plan";
import { clock, windowLabel, windowLabelHi } from "@/lib/time";
import type { Field, Lang, Score, Soil } from "@/lib/types";
import { Button } from "@/components/ui/button";

const BAND_CLASS = {
  Act: "border-t-[oklch(0.48_0.14_40)] bg-[oklch(0.97_0.02_50)]",
  Watch: "border-t-[oklch(0.62_0.12_80)] bg-[oklch(0.98_0.02_90)]",
  Clear: "border-t-[oklch(0.5_0.08_150)] bg-card",
} as const;

const PILL_CLASS = {
  Act: "bg-[oklch(0.48_0.14_40)] text-[oklch(0.98_0.01_90)]",
  Watch: "bg-[oklch(0.72_0.12_80)] text-[oklch(0.25_0.04_70)]",
  Clear: "bg-[oklch(0.45_0.08_150)] text-[oklch(0.98_0.01_150)]",
} as const;

export function FieldCard({
  field,
  score,
  lang,
  selected,
  pending,
  onSelect,
  onSoil,
  onEdit,
  onRemove,
}: {
  field: Field;
  score: Score;
  lang: Lang;
  selected: boolean;
  pending: boolean;
  onSelect: () => void;
  onSoil: (soil: Soil) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const copy = planCopy(field, score, lang);
  const crop = CROP_INFO[field.crop];
  const stage = stageInfo(field.crop, field.stage);
  const coldest = score.coldest;

  return (
    <article
      className={`flex cursor-pointer flex-col gap-4 rounded-xl border border-border border-t-4 p-4 text-left ${BAND_CLASS[score.band]} ${selected ? "ring-2 ring-foreground/25" : ""}`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-wide text-muted-foreground uppercase">
            {lang === "hi" ? crop.hindi : crop.label}
            {" · "}
            {lang === "hi" ? stage.hindi : stage.label}
          </p>
          <h3 className="mt-1 text-xl font-medium">{field.name}</h3>
          <p className="text-sm text-muted-foreground">
            {field.place}
            {" · "}
            {acres(field.acres)}
            {" · "}
            {lang === "hi" ? SITING_INFO[field.siting].hindi : SITING_INFO[field.siting].label}
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide ${PILL_CLASS[score.band]}`}>
          {score.band}
        </span>
      </div>

      <p className="text-base leading-snug" lang={lang === "hi" ? "hi" : "en"}>
        {copy.sentence}
      </p>

      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Frost window</dt>
          <dd className="font-medium">
            {score.windowStart && score.windowEnd
              ? lang === "hi"
                ? windowLabelHi(score.windowStart, score.windowEnd)
                : windowLabel(score.windowStart, score.windowEnd)
              : "None"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Coldest canopy</dt>
          <dd className="font-medium">
            {coldest ? `${celsius(coldest.canopyC)}` : "—"}
            {coldest ? <span className="block text-xs font-normal text-muted-foreground">{clock(coldest.time)}</span> : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">If you do nothing</dt>
          <dd className="font-medium">{score.lossInr > 0 ? `₹${Math.round(score.lossInr).toLocaleString("en-IN")}` : "₹0"}</dd>
        </div>
      </dl>

      <ol className="list-decimal space-y-1 pl-4 text-sm" lang={lang === "hi" ? "hi" : "en"}>
        {copy.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <div className="space-y-1 text-xs leading-relaxed text-muted-foreground" lang={lang === "hi" ? "hi" : "en"}>
        {copy.reasons.map((reason) => (
          <p key={reason}>{reason}</p>
        ))}
        <p>{copy.money}</p>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
        <span className="text-xs text-muted-foreground">Soil</span>
        {SOILS.map((soil) => (
          <Button
            key={soil}
            size="sm"
            variant={field.soil === soil ? "default" : "outline"}
            disabled={pending}
            onClick={() => onSoil(soil)}
          >
            {soil === "dry" ? "Dry" : "Irrigated yesterday"}
          </Button>
        ))}
        <span className="grow" />
        <Button size="sm" variant="ghost" onClick={onEdit}>
          Edit
        </Button>
        {confirming ? (
          <>
            <Button size="sm" variant="destructive" disabled={pending} onClick={onRemove}>
              Remove
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Keep
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Remove
          </Button>
        )}
      </div>
    </article>
  );
}

const SOILS = ["dry", "irrigated"] as const;
