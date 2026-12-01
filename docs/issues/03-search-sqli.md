[Bug][Security] Search is built by string concatenation: a quote returns an HTML 500 and UNION returns the users table with passwords

**Environment:** EShop SUT backend (`../eshop-sut-fithcmus`, commit `4b0a04e`) on `http://localhost:3000`, Node + SQLite, fresh start (`scripts/start-sut.sh` reseeds the DB). Found while preparing HW05 (Performance Testing). Reproduce with `bash scripts/repro-bugs.sh 3`.

**Spec (SUT README, FR-05):** the search keyword must be handled safely.

**Actual**
- `GET /api/products?search='` returns **500** with an HTML page `<h1>Database Error</h1><p>SQLITE_ERROR: unrecognized token: "'"</p>` (the DB error text is exposed, and an API returns HTML instead of JSON).
- `GET /api/products?search=zzz%' UNION SELECT id,email,password,role,name,id FROM users --` returns **200** with the users table (email in `name`, plaintext password in `price`).

**Cause (code):** `backend/server.js`: the query is `` `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'` `` and the error handler does `res.status(500).send(`<h1>Database Error</h1><p>${err.message}</p>`)`.

**Fix direction:** use a bound parameter (`LIKE ?` with `'%' + q + '%'`) and return a JSON error.

**Note for the performance tests:** the workflow only sends normal keywords, so this is a functional/security finding only.

![repro](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/issues/bug3-search-sqli.png?raw=true)
