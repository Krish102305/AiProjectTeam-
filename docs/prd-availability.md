# On-demand availability

## Problem

Travelers can already find their pool, but the page does not say who is actually free tonight. A traveler needs to record whether they are free and, if they are, whether that is early evening or late night. After saving, they need to see how many other travelers are free in that same window tonight.

## User

A traveler who already has a `user_id` in the `travelers` table. They use the existing Find your pool page. They know their own `user_id`. They are not creating a new account or a new traveler.

## Tonight

Tonight is the calendar date on which the answer is saved. That date is stored with the answer. A count uses only answers saved on that same date. An answer saved on any earlier date is a previous day and is not part of tonight's number.

## Acceptance criteria

Do these by clicking on the Find your pool page. The page does not reload after any of them. The result appears in place under **Save availability**.

1. Choose a `user_id` that is already shown in the database sample, choose free tonight, choose Early evening, and press **Save availability**. A confirmation appears on the page without a reload.
2. Press **Save availability** again for that same `user_id` on the same night, this time choosing Late night. The new confirmation replaces the earlier one. Then choose a second known `user_id`, choose free tonight and Early evening, and save. That second confirmation's number does not include the first traveler. The first traveler was not added a second time.
3. With two known ids, save the first as free in Early evening. Save the second as free in Early evening. The second confirmation shows how many other travelers are free early evening tonight, and that number counts the first traveler and does not count the second traveler.
4. Choose a known `user_id`, choose free tonight, leave the time window empty, and press **Save availability**. The page shows an error and no confirmation count. Saving a different known `user_id` as free in either window does not include the traveler whose save was rejected.
5. Save a known `user_id` as free tonight in Early evening and note the confirmation number. That number does not include any traveler whose only answer was saved on a previous day. A traveler who has not saved tonight does not increase the number.
6. Leave the availability fields as they are. Enter age, drinks, smokes, education level, and diet, then press **Find my pool**. The pool, its averages, and the seating rule appear as they do today. This click does not show an availability confirmation or an availability error.
7. Save a known `user_id` as free tonight in Early evening. Save a second known `user_id` as free in Early evening and note that the number includes the first traveler. Save the first `user_id` again as not free tonight, without choosing a window. The page confirms that this traveler is not free tonight and shows no count. Save the second `user_id` again as free in Early evening. The number no longer includes the first traveler.
8. Leave `user_id` blank and press **Save availability**. The page shows an error. Enter a `user_id` that is not in the database sample and press **Save availability**. The page shows an error. Neither click shows a count. A later successful save by a known `user_id` still shows the same number it showed before these two errors.

## Data needed

Availability is stored in an `availability` table, not on the `travelers` row. The `travelers` columns stay unchanged: `user_id`, `age`, `sex`, `drinks`, `smokes`, `education_level`, and `diet_strictness`.

Each availability row has:

| Field | Meaning |
| --- | --- |
| `user_id` | The existing traveler this answer belongs to. |
| `saved_on` | The date the answer was saved. This date is tonight for that answer. |
| `free_tonight` | `true` when the traveler is free tonight. `false` when the traveler is not free. |
| `time_window` | `early_evening` or `late_night` when `free_tonight` is `true`. `null` when `free_tonight` is `false`. |

There is one row per `user_id` per `saved_on`. Saving again on that same date updates that row. It does not insert another row. Rows from other dates stay stored and are ignored by tonight's count.

Not free is stored as a row, not by deleting one. For a traveler who saves as not free, the row for that `user_id` and tonight's `saved_on` is:

- `free_tonight` = `false`
- `time_window` = `null`

Tonight's count for a window is the number of availability rows where `saved_on` is tonight, `free_tonight` is `true`, `time_window` is that window, and `user_id` is not the traveler who just saved.

## Endpoint contract

`POST /availability`

This is the only new endpoint. **Find my pool** keeps using its existing endpoint.

### Request

```json
{
  "user_id": 1,
  "free_tonight": true,
  "time_window": "early_evening"
}
```

- `user_id` is an integer and must already exist in `travelers`.
- `free_tonight` is `true` or `false`.
- When `free_tonight` is `true`, `time_window` is `early_evening` or `late_night`.
- When `free_tonight` is `false`, `time_window` is `null`.

A not-free request looks like this:

```json
{
  "user_id": 1,
  "free_tonight": false,
  "time_window": null
}
```

### Success response

Status 200. The page updates in place and does not reload.

When the traveler is free:

```json
{
  "user_id": 1,
  "free_tonight": true,
  "time_window": "early_evening",
  "saved_on": "2026-12-01",
  "others_free": 4
}
```

`saved_on` is tonight, the date this answer was saved. `others_free` counts other travelers who are free in that same window on that same date. It does not count this `user_id`. It does not count rows with an earlier `saved_on`. It does not count rows stored as not free.

When the traveler is not free:

```json
{
  "user_id": 1,
  "free_tonight": false,
  "time_window": null,
  "saved_on": "2026-12-01"
}
```

This response has no `others_free` field. The page shows a confirmation and no count.

### Error response

Status 400. Nothing is written or updated in `availability`. Nobody's count changes.

```json
{
  "error": "Enter a user_id that is already in the traveler list."
}
```

A blank `user_id` and an unknown `user_id` both return this status and this shape. The page shows the `error` text.

The same status and shape are returned, and nothing is saved, when `free_tonight` is `true` and `time_window` is missing, blank, or not `early_evening` or `late_night`.

## Screen

The screen is the existing Find your pool page. The pool fields, **Find my pool**, and the pool result stay where they are and behave as they do today.

The availability controls are a `user_id` field, a free-tonight choice of Yes or No, a time-window choice of Early evening or Late night, and **Save availability**. The window choice is used only when the traveler chooses Yes.

**Save availability** sends only `user_id`, `free_tonight`, and `time_window`. Under that button, the page shows one result:

- Free: `4 other travelers are free early evening.` The number is `others_free`, and the words name the saved window. The sentence appears without a page reload.
- Not free: `You are not free tonight.` No number is shown.
- Rejected: the `error` text from the 400 response. No number is shown.

A later save replaces the result that was already on the page.

## Out of scope

This feature does not change:

- the matching model
- **Find my pool**
- notifications
- logins
- creating new travelers

## Assumptions

These were not confirmed. The checks and contract above use them until you say otherwise.

- Tonight's calendar date is the server's local date at the moment the save succeeds. The timezone is not specified.
- A blank `user_id`, an unknown `user_id`, and free with no window all return HTTP 400 with an `error` string. The page shows that string.
- The blank and unknown `user_id` message is `Enter a user_id that is already in the traveler list.` The missing-window message is `Choose a time window.`
- The request fields are named `user_id`, `free_tonight`, and `time_window`. The windows are stored as `early_evening` and `late_night`. The count field is named `others_free`.
- Not free is a stored row with `free_tonight` false and `time_window` null. It is not represented by deleting the traveler's availability row.
- One traveler has one availability row per `saved_on`. A second save on that date updates the row. Older dates are kept.
- The confirmation sentences are `4 other travelers are free early evening.` and `You are not free tonight.`
- Free tonight starts on No, and the window choice is hidden until the traveler chooses Yes.
- The number is calculated when the traveler presses **Save availability**. Other open pages do not update until those travelers save again.
