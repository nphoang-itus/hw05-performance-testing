[Bug] Account lockout: counter increases by 2 per failure and the lock lasts 180 s (spec: +1 and 30 s)

**Environment:** EShop SUT backend (`../eshop-sut-fithcmus`, commit `4b0a04e`) on `http://localhost:3000`, Node + SQLite, fresh start (`scripts/start-sut.sh` reseeds the DB). Found while preparing HW05 (Performance Testing). Reproduce with `bash scripts/repro-bugs.sh 1`.

**Spec (SUT README, FR-02):** after each wrong login the counter increases by exactly 1; at 3 or more consecutive failures the account is locked for 30 seconds.

**Actual:** the account is locked after only **2** wrong logins and stays locked for **180 s**. `login_attempts` is `4` after two failures.

**Steps**
1. Start the backend and register `lockprobe@example.com`.
2. `POST /api/login` with a wrong password twice (both return 401).
3. A third request returns 403 `Tài khoản đã bị khóa...`, and so does the *correct* password.
4. DB: `login_attempts = 4`, `locked_until` = now + 180 s.

**Cause (code):** `backend/server.js`, login handler: `const newAttempts = user.login_attempts + 2;` and `Date.now() + 180000`.

**Impact:** legitimate users are locked out one attempt too early and for 6x longer than specified. It also shaped the load-test design: a Stress/Spike run that reuses accounts needs a backend restart to clear the lock.

![repro](https://github.com/nphoang-itus/hw05-performance-testing/blob/main/evidence/issues/bug1-lockout.png?raw=true)
