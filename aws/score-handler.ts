import type { Field, HourPoint } from "../lib/types";
import { scoreField } from "../lib/risk";

type ScoreEvent = {
  field?: Field;
  hours?: HourPoint[];
};

/**
 * Same score the web app runs. An EventBridge rule would call this
 * once an hour with a stored field and a fresh forecast.
 * The local app does not require this function to be deployed.
 */
export async function handler(event: ScoreEvent) {
  if (!event.field || !event.hours) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "field and hours are required" }),
    };
  }
  try {
    const score = scoreField(event.field, event.hours);
    return { statusCode: 200, body: JSON.stringify(score) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Score failed.";
    return { statusCode: 400, body: JSON.stringify({ error: message }) };
  }
}
