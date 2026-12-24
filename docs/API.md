# API

For your other apps. Create a token on the family page and send it with each request:

```sh
curl -H "Authorization: Bearer fk_..." https://your-kitchen/api/v1/recipes?q=steak
```

| Request | Returns |
|---|---|
| `GET /api/v1/recipes` | Every recipe, with ingredients and steps. `?q=` filters by name |
| `GET /api/v1/recipes/{id}` | One recipe, or 404 |
| `GET /api/v1/members` | People: `id`, `name` |
| `GET /api/v1/cook-log` | Meals cooked, newest first. `?since=YYYY-MM-DD` limits it and leaves out unknown dates |
| `POST /api/v1/cook-log` | Logs a cooked recipe. Returns 201 and its `id` |

```json
{ "recipeId": 1, "cookedOn": "2026-12-24", "memberId": 2, "servings": 4 }
```

Only `recipeId` is required. Leave out `cookedOn` when the date is not known.

Errors are `{ "error": "..." }` with status 400, 401 or 404. New fields may be added to v1; existing ones will not change meaning.
