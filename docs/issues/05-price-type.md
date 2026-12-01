[Bug] GET /api/products/:id returns `price` as a string for even ids and as a number for odd ids

**Environment:** EShop SUT backend (`../eshop-sut-fithcmus`, commit `4b0a04e`) on `http://localhost:3000`, Node + SQLite, fresh start (`scripts/start-sut.sh` reseeds the DB). Found while preparing HW05 (Performance Testing). Reproduce with `bash scripts/repro-bugs.sh 5`.

**Actual:** `/api/products/1` returns `"price":30000000` (number), `/api/products/2` returns `"price":"28000000"` (string), `/3` a number, `/4` a string. The list endpoint returns numbers for all products.

**Cause (code):** `backend/server.js`: `if (row.id % 2 === 0) row.price = row.price.toString();`.

**Impact:** clients that do arithmetic or strict type checks break for half of the products, and the list and detail endpoints disagree.

![repro](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/issues/bug5-price-type.png?raw=true)
