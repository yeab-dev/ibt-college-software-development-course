# Bad bodies — expected results (Day 63)

| File | Send it to | Expected | Closed by |
|---|---|---|---|
| `roles-staff.json` | `POST /api/v1/auth/register` | 400, message names `roles`; no staff user created | `forbidNonWhitelisted` plus explicit field assignment in `AuthService.register` |
| `nosql-email.json` | `POST /api/v1/auth/login` | 400, message names `email` | `@IsEmail()` in `CredentialsDto` — data never reaches the service |

`attack.sh` also generates a 5 MB JSON body in a temporary directory (never
committed) and expects a 413 in the five-field error shape.

Both DTO defences matter even though this app has no NoSQL database: the same
validation that keeps the API tidy is what turns an injected operator object
into a plain 400.
