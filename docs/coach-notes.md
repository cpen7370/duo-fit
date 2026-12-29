# Coach feedback and workout changes

## What the app records when you log a planned workout

Each exercise keeps:

- `planned_name` and `planned`: what the plan asked for.
- `name`: what was actually done. If it differs from `planned_name`, it shows as a swap.
- `status`: `done`, `changed` (did something else) or `skipped`.
- `comment`: a note for the coach.
- `mode`: `weights` (reps and weight), `cardio` (time, distance, pace) or `check` (warm ups).

Unsaved entries are kept on the phone (AsyncStorage, or localStorage on the web app) until the workout is saved.

## Where coach feedback lives

Feedback is stored in the week's plan, in `plans.data.coach_notes`. No database change is needed.

```json
{
  "coach_notes": [
    {
      "id": "w1-mon-workout",
      "date": "2026-12-21",
      "about": "workout",
      "ref": "<workout id>",
      "title": "Monday review",
      "text": "What went well, what to change next time."
    }
  ]
}
```

`about` is `workout`, `checkin`, `food` or `week`. A note whose `ref` matches a workout or check-in id shows on that screen. Notes from the last week also show on Today, and all of them show under Me, then Coach feedback.

## Sunday check-in extras

Answers that have no column of their own (glutes, knee and back pain, sessions done, wins, struggles, food, questions) are saved as JSON in `checkins.notes`, as `{"v":1, ...}`. Older plain text notes still display.

## Coach inbox

Messages between a person and their coach live in a special `plans` row with
`start_date` and `end_date` set to `2000-01-01` (`week_number` 0, title
"Coach inbox"). `data` is `{ kind: "inbox", checks: "<when the coach reads it>",
messages: [{ id, at, from: "me" | "coach", text, done? }] }`. The app shows the
inbox only when that row exists, and hides it from the weekly plans list.

The coach reads new `me` messages, makes the change they ask for (food log,
workout, check-in, plan), sets `done: true` on each, and appends one `coach`
reply. Read the row fresh right before writing so a message sent a moment ago
is not lost.

## App feedback

Each person's feedback about the app itself lives in a special `plans` row
with `start_date` and `end_date` `2000-01-02` (title "App feedback"). `data`
is `{ kind: "feedback", items: [{ id, at, kind: "problem" | "idea" |
"confusing" | "like", screen, text, status?: "seen" | "planned" | "done" |
"not now", reply? }] }`. The app creates the row on the first send. The coach
sets `status` and `reply` on each item; the person sees them on the App
feedback screen. Rows before 2001 are never shown as weekly plans.

## Cheers and health data

- Cheers each person GIVES live in their own `plans` row with `start_date`
  `2000-01-03`: `data = { kind: "cheers", items: [{ id, at, workout_id, emoji,
  text? }] }`. The partner reads it to show cheers on their own workouts.
- Steps from Health Connect (Android) live in a `plans` row with `start_date`
  `2000-01-04`: `data = { kind: "health", synced_at, steps: { "YYYY-MM-DD":
  count } }`. Weigh-ins and workouts brought in from Health Connect go into the
  normal tables; imported workouts have `[from health: <id>]` in their notes.

## Privacy: the coach inbox is encrypted

Coach features are only for a person whose sign-in account has a
`user_metadata.coach_key` (64 hex characters). Without it the app hides the
Coach tab, messages, coach notes, check-ins and weekly plans. A partner's
plan, check-ins and coach notes are never shown on Team.

The inbox row (`start_date` 2000-01-01) holds `{ kind: "inbox", enc: { v: 1,
iv, ct } }`: AES-256-GCM over JSON `{ checks, messages, coach_notes }`. All
coach notes live here (not on weekly plan rows), so a partner account, which
can read the row, sees only scrambled text. Older plain `messages` or
`coach_notes` found in the row are merged in when it is opened.

Coaches read and write it with the person's own access token:

    node scripts/coach-inbox.mjs read  <token-file>              > inbox.json
    node scripts/coach-inbox.mjs write <token-file> inbox.json

Never put coach notes in a weekly plan row again, and never commit a key.
