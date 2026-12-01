# AI Critique

The failures that taught me most were not obvious mistakes. They were confident answers that looked checked but were not.

**A wrong expectation, copied from somewhere else.** Claude designed the Stress plan around a seminar report in which the system saturated near 86 req/s, so it planned 600 threads. My exploratory probe found a knee at about 2,000 threads and a plateau near 9,000 req/s, which is more than an order of magnitude away. Claude treated another system's number as a fact about mine.

**A wrong instrument.** The CPU monitor that Claude wrote reported node at about 70%, while `htop` in a screenshot showed 128%. Calibration against CPU-time deltas proved the monitor read 35–50% low, and every CPU claim built on it had to be withdrawn. Claude never validated its own measuring tool, and its fluent summaries gave no hint that the input was bad.

**A blind analysis that invented evidence.** When a second Claude instance read only the HTML report, it called the whole-run average (4.9k req/s) a ceiling when the real plateau was 8.1–8.6k, trusted a canary that ran after the load had ended, and described bcrypt, stock and `cart_items` that do not exist in `server.js`. A report-only view cannot expose these errors, and the AI had no way to say "I cannot know this from here".

**The principle.** AI is good at producing plausible, well-structured text. It is poor at knowing which parts it has not measured. I now treat every AI number as a hypothesis until I reproduce it from the raw `.jtl`, the source code or a second independent tool, and I ask the AI to label each claim as measured, copied or guessed.
