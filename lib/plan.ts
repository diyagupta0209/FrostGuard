import { CROP_INFO, SITING_INFO, SOIL_INFO, stageInfo } from "./crops";
import { celsius, inr, inrAbout, pct } from "./format";
import { clock, clockHi, windowLabel, windowLabelHi } from "./time";
import type { Field, Lang, Score } from "./types";

export type PlanCopy = {
  sentence: string;
  steps: string[];
  reasons: string[];
  money: string;
};

export function planCopy(field: Field, score: Score, lang: Lang): PlanCopy {
  return {
    sentence: sentence(field, score, lang),
    steps: steps(field, score, lang),
    reasons: reasons(field, score, lang),
    money: money(field, score, lang),
  };
}

export function emailDraft(field: Field, score: Score, lang: Lang): { subject: string; body: string } | null {
  if (score.band !== "Act" || !score.deadline) return null;
  const copy = planCopy(field, score, lang);
  const by = lang === "hi" ? clockHi(score.deadline) : clock(score.deadline);
  const subject =
    lang === "hi"
      ? `FrostGuard: ${field.name} पर ${by} से पहले कदम उठाएँ`
      : `FrostGuard: act on ${field.name} before ${by}`;
  const footer =
    lang === "hi"
      ? "यह संदेश तब जाता है जब पट्टी Act बनती है, और सिर्फ तब जब सिंचाई अभी भी काम आए। रात 2 बजे दोबारा नहीं जाता।"
      : "This mail goes out when the band becomes Act, and only while irrigation still helps. It does not write again at 2 AM.";
  const body = [copy.sentence, "", ...copy.steps.map((step, index) => `${index + 1}. ${step}`), "", footer].join(
    "\n",
  );
  return { subject, body };
}

function sentence(field: Field, score: Score, lang: Lang): string {
  if (score.band === "Act" && score.windowStart && score.windowEnd && score.deadline) {
    const loss = inrAbout(score.lossInr);
    if (lang === "hi") {
      return `${clockHi(score.deadline)} से पहले कदम उठाएँ। ${field.name} पर पाला ${windowLabelHi(score.windowStart, score.windowEnd)} तक। करीब ${loss} का जोखिम।`;
    }
    return `Act before ${clock(score.deadline)}. Frost on ${field.name} from ${windowLabel(score.windowStart, score.windowEnd)}. About ${loss} at risk.`;
  }
  if (score.band === "Watch") {
    if (lang === "hi") {
      return `${field.name} पर आज खर्चा न करें। आसमान अभी बदल सकता है। रात 8 बजे का अपडेट देखें।`;
    }
    return `No spend on ${field.name} tonight. The sky can still slip. Check again after 8 PM.`;
  }
  if (lang === "hi") {
    return `${field.name} आज रात सुरक्षित है। सोने से पहले कुछ करने की ज़रूरत नहीं।`;
  }
  return `${field.name} stays clear tonight. Nothing to do before you sleep.`;
}

function steps(field: Field, score: Score, lang: Lang): string[] {
  const by = score.deadline ? (lang === "hi" ? clockHi(score.deadline) : clock(score.deadline)) : null;
  if (score.band === "Act" && score.radiative && by) {
    return lang === "hi"
      ? [
          `${by} से पहले सिंचाई कर दें, ताकि मिट्टी दिन की गर्मी पकड़ सके।`,
          "सोने से पहले खेत के निचले किनारे को ढक दें।",
          "भोर में छिड़काव न करें। गीली पत्तियाँ पहले जमती हैं।",
        ]
      : [
          `Irrigate by ${by} so the wet soil can hold the day's heat.`,
          "Cover the low edge of the field before you sleep.",
          "Do not spray at dawn. Wet leaves freeze first.",
        ];
  }
  if (score.band === "Act" && by) {
    return lang === "hi"
      ? [
          `${by} से पहले सिंचाई कर दें। हवा कुछ गर्मी उड़ा देगी।`,
          "तेज़ हवा में ढकाव कम काम आता है। सिर्फ सबसे खुली क्यारियों पर लगाएँ।",
          "भोर में छिड़काव न करें।",
        ]
      : [
          `Irrigate by ${by} if you still can. Wind will strip some of the heat.`,
          "Covers do less on a windy night. Use them only on the most exposed rows.",
          "Do not spray at dawn.",
        ];
  }
  if (score.band === "Watch") {
    const critical = celsius(score.criticalC);
    return lang === "hi"
      ? [
          "अभी सिंचाई या ढकाव न करें।",
          "रात 8 बजे का पूर्वानुमान देखें। कार्ड Act बने तभी कदम उठाएँ।",
          `${fieldLabel(field, lang)} का कैनोपी ${critical} के क्रिटिकल तापमान से ऊपर है।`,
        ]
      : [
          "Do not irrigate or cover yet.",
          "Read the 8 PM update. Act only if this card turns to Act.",
          `${fieldLabel(field, lang)} stays above its critical temperature of ${critical}.`,
        ];
  }
  return lang === "hi"
    ? ["न सिंचाई, न ढकाव, न भोर के छिड़काव में बदलाव।", "अगली जाँच कल शाम होगी।"]
    : ["No irrigation, no covers, no change to the dawn spray.", "The next check is tomorrow evening."];
}

function reasons(field: Field, score: Score, lang: Lang): string[] {
  const lines: string[] = [];
  const coldest = score.coldest;
  if (coldest) {
    const siting = SITING_INFO[field.siting];
    const soil = SOIL_INFO[field.soil];
    const sitingName = lang === "hi" ? siting.hindi : siting.label;
    const soilName = lang === "hi" ? soil.hindi : soil.label;
    const at = lang === "hi" ? clockHi(coldest.time) : clock(coldest.time);
    lines.push(
      lang === "hi"
        ? `सबसे ठंडा कैनोपी ${celsius(coldest.canopyC)}, ${at} पर। हवा ${celsius(coldest.tempC)} ${term(sitingName, score.sitingDeltaC)} ${term(soilName, score.moistureBufferC)}।`
        : `Coldest canopy ${celsius(coldest.canopyC)} at ${at} = air ${celsius(coldest.tempC)} ${term(sitingName, score.sitingDeltaC)} ${term(soilName, score.moistureBufferC)}.`,
    );
  }
  if (score.hoursBelow > 0 && score.windowStart && score.windowEnd) {
    const span = lang === "hi" ? windowLabelHi(score.windowStart, score.windowEnd) : windowLabel(score.windowStart, score.windowEnd);
    lines.push(
      lang === "hi"
        ? `${celsius(score.criticalC)} या उससे नीचे ${score.hoursBelow} घंटे, ${span}।`
        : `At or below ${celsius(score.criticalC)} for ${score.hoursBelow} hours, ${span}.`,
    );
  } else {
    lines.push(
      lang === "hi"
        ? `कैनोपी ${celsius(score.criticalC)} से ऊपर रहता है। यह ${fieldLabel(field, lang)} की सीमा है।`
        : `Canopy stays above ${celsius(score.criticalC)}, the limit for ${fieldLabel(field, lang)}.`,
    );
  }
  lines.push(
    score.radiative
      ? lang === "hi"
        ? "हवा 2 मी/से से धीमी है और आसमान साफ है, इसलिए ठंडी हवा निचले खेत में जम सकती है।"
        : "Wind stays under 2 m/s and the sky is clear, so cold air can pool in a low field."
      : lang === "hi"
        ? "हवा या बादल रेडिएटिव पाला तोड़ते हैं। जोखिम हवा के तापमान से आता है।"
        : "Wind or cloud breaks a radiative frost. The risk is the air temperature itself.",
  );
  return lines;
}

function money(field: Field, score: Score, lang: Lang): string {
  const crop = CROP_INFO[field.crop];
  if (score.lossInr <= 0) {
    return lang === "hi"
      ? "इस खेत पर उपज का नुकसान नहीं गिना गया। कैनोपी क्रिटिकल तापमान से ऊपर है।"
      : "No yield loss priced in. The canopy stays above the critical temperature.";
  }
  const formula = `${acresPlain(field.acres)} × ${crop.qPerAcre} q/acre × ${inr(crop.priceInr)}/q × ${pct(score.damageFraction)} = ${inr(Math.round(score.lossInr))}`;
  return lang === "hi"
    ? `${formula}. मंडी भाव डेमो के लिए तय है, लाइव भाव नहीं।`
    : `${formula}. Mandi price is locked for the demo, not a live quote.`;
}

function fieldLabel(field: Field, lang: Lang): string {
  const crop = CROP_INFO[field.crop];
  const stage = stageInfo(field.crop, field.stage);
  if (lang === "hi") return `${crop.hindi}, ${stage.hindi}`;
  return `${crop.label.toLowerCase()} at ${stage.label.toLowerCase()}`;
}

function term(label: string, delta: number): string {
  const sign = delta < 0 ? "−" : "+";
  return `${sign} ${label} ${celsius(Math.abs(delta))}`;
}

function acresPlain(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}
