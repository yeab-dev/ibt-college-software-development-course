# Day 54 notes

## The seven request-lifecycle stages

In order, as taught in the deck:

1. Middleware
2. Guards
3. Interceptors (before the handler)
4. Pipes
5. Handler (the controller method)
6. Interceptors again (after the handler)
7. Exception filters

The order tells you where code belongs: validation at the edge (pipes), cross-cutting work in middleware/guards/interceptors, and error shaping in a filter.

## The three deliberate DI failures

The exercise asks for a missing provider, a missing export and a missing import. The shape of each Nest error is:

- **Missing provider** (remove `OrdersService` from `OrdersModule.providers`): `Nest can't resolve dependencies of the OrdersController (?). Please make sure that the argument OrdersService at index [0] is available in the OrdersModule context.`
- **Missing export** (remove `RestaurantsService` from `RestaurantsModule.exports` while `OrdersService` injects it): `Nest can't resolve dependencies of the OrdersService (?). Please make sure that the argument RestaurantsService at index [1] is available in the OrdersModule context.` — Nest cannot obtain it because the owning module does not export it.
- **Missing import** (remove `RestaurantsModule` from `OrdersModule.imports`): the same `Nest can't resolve dependencies of the OrdersService ...` message, but the fix is to import the module rather than export the provider.

In all three cases the app fails at boot, not on the first request. That is the point of the exercise: DI errors are startup errors.
