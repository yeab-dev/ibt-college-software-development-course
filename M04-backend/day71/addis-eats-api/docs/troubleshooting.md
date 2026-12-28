# Day 55 — troubleshooting checklist

From the Day 55 deck. The homework asks you to break each one deliberately and paste the exact error text you get; the "what to look for" column is the reference so you can tell whether you reproduced the right failure.

| Symptom | Almost always | Fix | What to look for |
|---|---|---|---|
| Cannot GET `/api/restaurants` | Module not imported in `AppModule` | Check the startup log for the controller | No `RestaurantsController {...}` line in the boot log |
| Can't resolve dependencies `(?)` | Provider missing, or not exported | Add to `providers`; export and import | `Nest can't resolve dependencies of the ...` at startup |
| Response is `{}` not an array | Returned a `Map` or an iterator | Spread it: `[...map.values()]` | `{}` with no items |
| 404 on an id that exists | Comparing `"1"` with `1` | Add `ParseIntPipe` to `@Param` | 404 for `/restaurants/1` even though seed id 1 exists |
| Unknown fields are stored | `whitelist: true` missing | Set it in the `ValidationPipe` options | Response echoes the extra field |
| Validation never runs | The pipe is not registered globally | `app.useGlobalPipes` in `main.ts` | A bad `area` still returns 201 |
| 500 instead of 404 | A domain error reaching the client | Throw `NotFoundException`, or add a filter | Stack trace or `statusCode: 500` |
| `EADDRINUSE :3000` | A previous run is still alive | Kill it, or change the port | Boot fails before routes are mapped |
| Changes do not take effect | Not running `start:dev` | Use watch mode, and check it recompiled | Old behaviour after editing a file |
