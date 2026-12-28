# Gaps

| # | Gap | Reason / decision |
|---|---|---|
| 1 | In-memory repositories | Specified design for Module 04; Module 5 swaps in PostgreSQL/MongoDB behind the same interfaces. |
| 2 | Per-device session revocation | Not built: one refresh hash per user means logout revokes all devices. Considered and refused — a session table belongs with a real store in Module 5. |
| 3 | Courier order history policy | `OrderPolicy` has no `history` action; couriers see assigned orders through `read`. |
| 4 | In-memory throttler counters | Multiple processes each keep their own counters; Redis-backed throttling is a Module 7 concern. |
| 5 | No payment gateway | `PaymentsModule` is a placeholder; order capture and TeleBirr number validation exist, settlement does not. |
| 6 | No push notifications outside sockets | Socket.IO covers live browsers; mobile APNs/FCM is out of scope. |
| 7 | Console mailer by default | Deliberate: a clean clone must not require SMTP credentials. Set `MAIL_DRIVER=smtp` for real mail. |
