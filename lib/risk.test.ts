import assert from "node:assert/strict";
import { test } from "node:test";
import { SEED_FIELDS } from "./fields";
import { scenarioHours } from "./scenario";
import { scoreField } from "./risk";
import { fromIst, nightBounds } from "./time";

const potato = SEED_FIELDS[0];
const wheat = SEED_FIELDS[1];
const calm = scenarioHours("radiative");
const windy = scenarioHours("windy");

test("saved calm night: potato pocket is Act near 22%, wheat ridge is Watch at ₹0", () => {
  const potatoScore = scoreField(potato, calm);
  const wheatScore = scoreField(wheat, calm);

  assert.equal(potatoScore.band, "Act");
  assert.equal(potatoScore.radiative, true);
  assert.equal(potatoScore.hoursBelow, 4);
  assert.ok(potatoScore.damageFraction > 0.21 && potatoScore.damageFraction < 0.23);
  assert.ok(potatoScore.lossInr > 45000 && potatoScore.lossInr < 50000);
  assert.equal(potatoScore.deadline, fromIst(2026, 1, 8, 19, 30).toISOString());
  assert.equal(potatoScore.windowStart, fromIst(2026, 1, 9, 2).toISOString());
  assert.equal(potatoScore.windowEnd, fromIst(2026, 1, 9, 5).toISOString());
  assert.ok(potatoScore.coldest);
  assert.ok(potatoScore.coldest.canopyC < 0);

  assert.equal(wheatScore.band, "Watch");
  assert.equal(wheatScore.hoursBelow, 0);
  assert.equal(wheatScore.lossInr, 0);
  assert.equal(wheatScore.deadline, null);
});

test("the same air with wind is still Act on the potato, and Clear on the wheat", () => {
  const potatoScore = scoreField(potato, windy);
  const wheatScore = scoreField(wheat, windy);
  assert.equal(potatoScore.band, "Act");
  assert.equal(potatoScore.radiative, false);
  assert.ok(potatoScore.lossInr < scoreField(potato, calm).lossInr);
  assert.equal(wheatScore.band, "Clear");
  assert.equal(wheatScore.lossInr, 0);
});

test("irrigating the potato pocket lifts it off Act", () => {
  const watered = scoreField({ ...potato, soil: "irrigated" }, calm);
  assert.notEqual(watered.band, "Act");
  assert.equal(watered.hoursBelow, 0);
  assert.equal(watered.lossInr, 0);
  assert.ok(watered.coldest);
  assert.ok(watered.coldest.canopyC > 0);
});

test("damage never exceeds the stage cap on a brutal night", () => {
  const brutal = calm.map((hour) => ({ ...hour, tempC: hour.tempC - 12 }));
  const score = scoreField(potato, brutal);
  assert.equal(score.band, "Act");
  assert.ok(score.damageFraction <= score.stageCap + 1e-9);
  assert.equal(score.damageFraction, score.stageCap);
});

test("night window follows Asia/Kolkata", () => {
  const evening = nightBounds(new Date("2026-12-17T13:39:00.000Z"));
  assert.equal(evening.start.toISOString(), fromIst(2026, 12, 17, 18).toISOString());
  assert.equal(evening.end.toISOString(), fromIst(2026, 12, 18, 8).toISOString());

  const beforeDawn = nightBounds(new Date("2026-12-17T01:00:00.000Z"));
  assert.equal(beforeDawn.start.toISOString(), fromIst(2026, 12, 16, 18).toISOString());
  assert.equal(beforeDawn.end.toISOString(), fromIst(2026, 12, 17, 8).toISOString());
});

test("missing weather cannot be scored as Clear", () => {
  assert.throws(() => scoreField(potato, []), /unavailable/);
});
test("invalid and nonconsecutive weather readings are rejected", () => {
  assert.throws(() => scoreField(potato, [{ ...calm[0], tempC: NaN }]), /invalid/);
  assert.throws(() => scoreField(potato, [calm[0], calm[0]]), /consecutive/);
  assert.throws(() => scoreField(potato, [calm[0], calm[2]]), /consecutive/);
});
