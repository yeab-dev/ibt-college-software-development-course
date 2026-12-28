# Reflection

## What I would do differently
I would wire the event emitter and the queue on the first day of the real-time and jobs features rather than discovering in the integration audit that the service had grown direct imports. That would have kept layering clean from the start instead of needing a dedicated refactor.

## What I did not understand until late
Day 66 — why an HTTP service should emit an event instead of calling the gateway directly. The reason is that a socket is just one consumer of a fact; a durable job is another, and neither belongs in the service's import list.

## The decision I am least sure about
Returning 404 rather than 403 for a resource a caller cannot see. It prevents enumeration, but it makes legitimate debugging harder; `GAPS.md` records the trade-off.

## What I want from Module 5
A real PostgreSQL repository behind the interfaces already written, so the in-memory maps become durable without rewriting the service layer.
