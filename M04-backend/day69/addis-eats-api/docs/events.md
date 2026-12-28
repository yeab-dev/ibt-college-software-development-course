# Events and rooms

`ORDER_STATUS_EVENT = 'order.status.changed'` — payload `{ orderId, from, to, customerId, courierId, restaurantId, reqId }`. Consumers: `OrdersGateway` (rooms `order:{id}`, `user:{id}`) and `NotificationsListener` (BullMQ jobs with date/id-based `jobId` dedupe).

`DISH_UPDATED_EVENT = 'dish.updated'` — payload `{ dishId, restaurantId, priceSantim, available }`. Consumer: `RestaurantsGateway`, emitting only to `restaurant:{restaurantId}`. Never `server.emit()`.

`OrdersGateway` authenticates the Socket.IO handshake with the access token and requires `OrderPolicy.can(user, 'read', order)` before joining an order room.
