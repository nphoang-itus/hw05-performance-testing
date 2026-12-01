[Bug][Security] POST /api/login returns the whole users row, including the stored plaintext password

**Environment:** EShop SUT backend (`../eshop-sut-fithcmus`, commit `4b0a04e`) on `http://localhost:3000`, Node + SQLite, fresh start (`scripts/start-sut.sh` reseeds the DB). Found while preparing HW05 (Performance Testing). Reproduce with `bash scripts/repro-bugs.sh 6`.

**Actual:** a successful login responds with `{"message","token","user":{...}}` where `user` is the complete DB row: `password` (plaintext, e.g. `"Test1234!"`), `login_attempts`, `locked_until`, `reset_token`, `shipping_address`, `phone`.

**Cause (code):** `backend/server.js`: `res.json({ message: "Login successful", token, user })` after `SELECT * FROM users`; passwords are stored and compared in plaintext (`user.password === password`).

**Fix direction:** return only `id`, `name`, `email`, `role`; hash the passwords.

![repro](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/issues/bug6-login-password.png?raw=true)
