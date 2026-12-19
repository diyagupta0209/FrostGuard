# FrostGuard

FrostGuard answers one question after sunset: does this field lose money tonight, and what is the last hour to do something about it.

A weather app reports the air temperature. FrostGuard adjusts that air for the field. A frost pocket runs 1.5°C colder. A ridge runs 0.5°C warmer. Soil irrigated yesterday holds about 0.8°C. The crop and its growth stage set the critical canopy temperature. Two or more hours at or below that line is **Act**. The screen then shows the frost window, a rupee figure with the arithmetic visible, and a three-step plan in English or Hindi.

The demo opens on a saved radiative frost near Samrala. North bund is potato in flower, in a frost pocket. Ridge plot is wheat still tillering. Same air, two decisions. Mark the potato soil as irrigated and the Act call lifts. Switch to the windy night and the advice changes, because covers do less when the wind is up.

## Run it

```bash
npm install
npm test
npm run dev
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317).

`npm test` checks the Samrala night: the potato is Act and priced near 22% of yield, the wheat is Watch at ₹0, irrigation takes the potato off Act, and a brutal night never exceeds the stage cap.

## What the bands mean

- **Act.** The canopy is at or below the critical temperature for at least two hours. Irrigate by 7:30 PM when the frost is in the early morning. Cover the low edge on a calm, clear night. Do not spray at dawn.
- **Watch.** This field is still above its limit, but the night is close or the sky is a radiative frost. Do not spend yet. Check the 8 PM update.
- **Clear.** Nothing to do before sleep.

Rupees are `acres × quintals per acre × a locked mandi price × the damage fraction`. The price is labeled as a demo. It is not a live mandi feed.

Critical temperatures are planning defaults in the same range as north-Indian winter advisories, not a field trial. Potato and open-field tomato sit near 0°C. Wheat at tillering can ride through a much colder night than wheat in flower.

## Live forecast

**Live sky** reads the coming night, 6 PM to 8 AM Asia/Kolkata, from [Open-Meteo](https://open-meteo.com/). A mild night should say Clear. The saved night is there so a demo still shows the decision when the real sky is warm.

Fields are stored in `data/fields.json` on this machine.

## The score, without a deployed account

`lib/risk.ts` is the whole model. `aws/score-handler.ts` is that function behind a Lambda-shaped handler an hourly EventBridge rule would call. This repo runs the decision locally. It does not send SMS, train a model, or call Bedrock. The Hindi sentences are a template filled from the score, so the band cannot be invented by a language model.

## Verification

GitHub Actions runs npm ci, npm test, npm run lint and npm run build. Locally run the same commands before merging.

## Deploy the scoring function to AWS

Prerequisites: AWS CLI configured with an authorized IAM identity, AWS SAM CLI, Node.js 22 and esbuild available on PATH (for example npm install -g esbuild). From the repository root:

```bash
sam build --template-file aws/template.yaml
sam deploy --guided
````

Use the stack output ScoreFunctionName to invoke the function with a JSON event containing a field and consecutive hourly readings, using aws lambda invoke. No public endpoint is created. The dashboard still scores locally; this template is a deployable scoring component, not a deployed or connected cloud backend. Delete the stack after the demo if no longer needed.

## Limitations

This is a shared, single-instance demonstration, not an authenticated multi-tenant service. Local JSON storage is not suitable for serverless persistence. Risk bands and financial loss estimates are heuristic scenarios, not validated crop damage forecasts. Confirm agricultural interventions with local experts. Automated notifications and Bedrock are not implemented. Do not represent them as working features.
