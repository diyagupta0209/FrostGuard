"use client";

import { useState } from "react";
import { CROP_INFO, SITING_INFO, SOIL_INFO, stageIds, stageInfo } from "@/lib/crops";
import { CROPS, SITINGS, SOILS, type CropId, type Field, type Siting, type Soil } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Draft = {
  name: string;
  place: string;
  lat: string;
  lon: string;
  crop: CropId;
  stage: string;
  acres: string;
  siting: Siting;
  soil: Soil;
};

const emptyDraft: Draft = {
  name: "",
  place: "",
  lat: "30.836",
  lon: "76.193",
  crop: "potato",
  stage: "flowering",
  acres: "1",
  siting: "pocket",
  soil: "dry",
};

export function FieldDialog({
  open,
  field,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  field: Field | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (field: Field) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[min(90vh,720px)] overflow-y-auto">
        {open ? (
          <FieldForm
            key={field?.id ?? "new"}
            field={field}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function FieldForm({
  field,
  onClose,
  onSaved,
}: {
  field: Field | null;
  onClose: () => void;
  onSaved: (field: Field) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() =>
    field
      ? {
          name: field.name,
          place: field.place,
          lat: String(field.lat),
          lon: String(field.lon),
          crop: field.crop,
          stage: field.stage,
          acres: String(field.acres),
          siting: field.siting,
          soil: field.soil,
        }
      : emptyDraft,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setSaving(true);
    setError(null);
    const payload = {
      name: draft.name,
      place: draft.place,
      lat: Number(draft.lat),
      lon: Number(draft.lon),
      crop: draft.crop,
      stage: draft.stage,
      acres: Number(draft.acres),
      siting: draft.siting,
      soil: draft.soil,
    };
    const response = await fetch(field ? `/api/fields/${field.id}` : "/api/fields", {
      method: field ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as { error?: string; field?: Field } | null;
    setSaving(false);
    if (!response.ok || !body?.field) {
      setError(body?.error ?? "The field could not be saved.");
      return;
    }
    onSaved(body.field);
    onClose();
  }

  const stages = stageIds(draft.crop);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{field ? `Edit ${field.name}` : "Add a field"}</DialogTitle>
        <DialogDescription>
          Crop, stage, and whether cold air pools here are what change the decision. The mandi price stays a labeled demo number.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Field name" className="sm:col-span-2">
          <Input value={draft.name} onChange={(event) => set("name", event.target.value)} placeholder="North bund" />
        </Field>
        <Field label="Village or district" className="sm:col-span-2">
          <Input value={draft.place} onChange={(event) => set("place", event.target.value)} placeholder="Samrala, Punjab" />
        </Field>
        <Choice
          label="Crop"
          value={draft.crop}
          onChange={(value) => {
            const crop = value as CropId;
            const nextStages = stageIds(crop);
            setDraft((current) => ({
              ...current,
              crop,
              stage: nextStages.includes(current.stage) ? current.stage : nextStages[0],
            }));
          }}
          options={CROPS.map((id) => ({ value: id, label: CROP_INFO[id].label }))}
        />
        <Choice
          label="Growth stage"
          value={draft.stage}
          onChange={(value) => set("stage", value)}
          options={stages.map((id) => ({ value: id, label: stageInfo(draft.crop, id).label }))}
        />
        <Field label="Acres">
          <Input
            inputMode="decimal"
            value={draft.acres}
            onChange={(event) => set("acres", event.target.value)}
          />
        </Field>
        <Choice
          label="Siting"
          value={draft.siting}
          onChange={(value) => set("siting", value as Siting)}
          options={SITINGS.map((id) => ({
            value: id,
            label: `${SITING_INFO[id].label} (${SITING_INFO[id].deltaC > 0 ? "+" : ""}${SITING_INFO[id].deltaC}°C)`,
          }))}
        />
        <Choice
          label="Soil tonight"
          value={draft.soil}
          onChange={(value) => set("soil", value as Soil)}
          options={SOILS.map((id) => ({
            value: id,
            label: `${SOIL_INFO[id].label} (${SOIL_INFO[id].bufferC > 0 ? "+" : ""}${SOIL_INFO[id].bufferC}°C)`,
          }))}
        />
        <Field label="Latitude">
          <Input inputMode="decimal" value={draft.lat} onChange={(event) => set("lat", event.target.value)} />
        </Field>
        <Field label="Longitude">
          <Input inputMode="decimal" value={draft.lon} onChange={(event) => set("lon", event.target.value)} />
        </Field>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving ? "Saving…" : field ? "Save field" : "Add field"}
        </Button>
      </DialogFooter>
    </>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5">{label}</Label>
      {children}
    </div>
  );
}

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <Label className="mb-1.5">{label}</Label>
      <Select
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") onChange(next);
        }}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
