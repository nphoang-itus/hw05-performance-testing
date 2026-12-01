[Bug] Checkout trusts the client's total_amount (negative values accepted) and does not clear the cart

**Environment:** EShop SUT backend (`../eshop-sut-fithcmus`, commit `4b0a04e`) on `http://localhost:3000`, Node + SQLite, fresh start (`scripts/start-sut.sh` reseeds the DB). Found while preparing HW05 (Performance Testing). Reproduce with `bash scripts/repro-bugs.sh 2`.

**Spec (SUT README, FR-08):** the backend must recompute the total from the cart and must not accept a `total_amount` sent by the client; after a successful checkout the cart is cleared.

**Actual**
- `POST /api/checkout {"total_amount":1}` creates an order with total `1`, and `{"total_amount":-500000}` creates an order with a **negative** total. Both return 200 `Checkout successful`.
- The cart is never read, and `GET /api/cart` still returns the item after checkout.

**Steps:** log in as `test@eshop.com`, `POST /api/cart` one item (100000), `POST /api/checkout` with `total_amount` 1, then -500000, then `GET /api/cart` and `GET /api/orders/my-orders`.

**Cause (code):** `backend/server.js` `/api/checkout` reads `total_amount` from `req.body` and runs a single `INSERT INTO orders`; `userCarts` is never cleared.

**Impact:** a client can set any price. For performance testing it also means checkout is one INSERT, so it is not a heavy transaction.

![repro](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/issues/bug2-checkout.png?raw=true)
