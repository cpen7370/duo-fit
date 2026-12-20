# Weekly plan format

One JSON file per week. `week-01.json` is the first week, Monday Dec 21 to Sunday Dec 27, 2026. Week N starts 7 x (N - 1) days later.

```json
{
  "week": 1,
  "start_date": "2026-12-21",
  "end_date": "2026-12-27",
  "title": "Week 1: Base building",
  "notes": "Anything for the whole week",
  "targets": { "calories": 1900, "protein_g": 150, "carbs_g": 180, "fat_g": 60, "steps": 9000 },
  "days": [
    {
      "date": "2026-12-21",
      "focus": "Lower strength",
      "sessions": [
        {
          "title": "Lower body A",
          "type": "strength",
          "duration_min": 60,
          "exercises": [
            { "name": "Goblet squat", "sets": 4, "reps": 10, "weight": 35, "rest": "90 s", "notes": "Slow lowering" },
            { "name": "Plank", "sets": 3, "time": "40 s" },
            { "name": "Easy run", "distance": "3 mi" }
          ]
        }
      ],
      "targets": { "calories": 2100 },
      "notes": "Optional note for the day"
    },
    { "date": "2026-12-24", "focus": "Rest", "rest": true }
  ]
}
```

Full example: [examples/week-01.json](examples/week-01.json).

## Rules

- Only `days` is required. If `start_date` is missing, it is worked out from `week`, or from the file name (`week-03.json` starts Jan 4, 2027). `end_date` defaults to 6 days after the start.
- Each day can use `date`, or a weekday name in `day` (`"Monday"`, `"tue"`), or `day_number` (1 to 7). `days` may also be an object keyed by weekday, such as `{ "monday": { ... } }`.
- `sessions` can also be called `workouts` or `workout`, and a session can be a plain string such as `"Run 3 miles"`. A day can list `exercises` directly.
- Exercise values can be numbers or text: `"reps": "8 each leg"`, `"weight": "14 lb ball"`. Numeric weights are pounds.
- `type` values that match the app's workout kinds are `strength`, `run`, `hyrox`, `conditioning`, `mobility`, `other`.
- Targets accept `calories` or `kcal`, `protein` or `protein_g`, `carbs` or `carbs_g`, `fat` or `fat_g`. Day targets override week targets, and plan targets override the targets in Settings.
- Em dashes in text are changed to commas so they never show up in the app.
