# Integration audit — Day 70

| Count | Before | After |
|---|---:|---:|
| Feature modules | 6 | 10 |
| Global providers | 8 | 11 |
| Config variables | 10 | 22 |
| Documented endpoints | 11 | 25 |
| Routes with `@Roles` | 6 | 10 |
| Routes with `@CheckPolicy` | 4 | 6 |
| DTOs with `@ApiProperty` | 9 | 14 |
| Collection shapes | 2 (array + Page) | 1 (Page) |
| Direct gateway imports in services | 1 | 0 |
| Unvalidated env reads | 3 | 0 |

Cheap fixes applied at audit: one Joi schema, one global providers ordering, one seed command, `.env.example` completed. Larger items moved to `GAPS.md` and the Days 72–74 backlog.
