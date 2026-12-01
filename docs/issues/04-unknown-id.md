[Bug] GET /api/products/:id returns 200 with {} for an unknown or invalid id (expected 404)

**Environment:** EShop SUT backend (`../eshop-sut-fithcmus`, commit `4b0a04e`) on `http://localhost:3000`, Node + SQLite, fresh start (`scripts/start-sut.sh` reseeds the DB). Found while preparing HW05 (Performance Testing). Reproduce with `bash scripts/repro-bugs.sh 4`.

**Actual:** `GET /api/products/99999` and `GET /api/products/abc` both return **200** with body `{}`.

**Expected:** 404 with an error body, so a client can tell "not found" from success.

**Cause (code):** `backend/server.js`: `if (!row) return res.status(200).json({});`.

**Impact on testing:** a load test that checks only the HTTP status reports these requests as successful. Our JMeter plans need a JSON Assertion on `$.id` to catch them.

![repro](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/issues/bug4-unknown-id.png?raw=true)
