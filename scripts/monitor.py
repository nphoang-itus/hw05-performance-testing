#!/usr/bin/env python3
"""Sample CPU / RSS / threads of the backend (node) and JMeter (java) once per second, plus TIME_WAIT count.

  python3 scripts/monitor.py <out.csv>      # runs until SIGTERM/SIGINT

CPU% = delta of the process's cumulative CPU time (`ps -o time`) / delta wall clock, i.e. % of ONE core
(>100 = several cores). v1 of this script used the 2nd sample of `top -l 2 -s 1`, which was calibrated on
2026-11-21 to read ~35-50% LOW under heavy load (top 67% vs top -s 2 106% vs cputime delta ~137%), so
resources.csv files written before that fix have unreliable CPU columns (RSS columns are fine).
Columns: time,epoch,node_cpu,node_ps_rss_mb,node_threads,java_cpu,java_ps_rss_mb,java_threads,time_wait
"""
import signal, subprocess, sys, time

stop = False
signal.signal(signal.SIGTERM, lambda *_: globals().update(stop=True))
signal.signal(signal.SIGINT, lambda *_: globals().update(stop=True))


def sh(cmd):
    return subprocess.run(cmd, shell=True, capture_output=True, text=True).stdout.strip()


def cputime(pid):
    t = sh(f"ps -o time= -p {pid}")
    if not t:
        return None
    sec = 0.0
    for part in t.split(":"):
        sec = sec * 60 + float(part)
    return sec


class Proc:
    def __init__(self):
        self.pid = None; self.ct = None; self.t = None

    def sample(self, pid, now):
        if not pid:
            self.pid = None
            return ("", "", "")
        ct = cputime(pid)
        if ct is None:
            return ("", "", "")
        cpu = ""
        if pid == self.pid and self.ct is not None and now > self.t:
            cpu = round(max(0.0, (ct - self.ct) / (now - self.t) * 100), 1)
        self.pid, self.ct, self.t = pid, ct, now
        rss = sh(f"ps -o rss= -p {pid}")
        thr = sh(f"ps -M -p {pid} | tail -n +2 | wc -l").strip()
        return (cpu, round(int(rss) / 1024, 1) if rss.isdigit() else "", thr)


def main():
    out = open(sys.argv[1], "w", buffering=1)
    out.write("time,epoch,node_cpu,node_ps_rss_mb,node_threads,java_cpu,java_ps_rss_mb,java_threads,time_wait\n")
    node, java = Proc(), Proc()
    n = 0
    nxt = time.time()
    while not stop:
        now = time.time()
        a = node.sample(sh("lsof -tiTCP:3000 -sTCP:LISTEN | head -1"), now)
        b = java.sample(sh("pgrep -f ApacheJMeter.jar | head -1"), now)
        tw = sh("netstat -an -p tcp | grep -c TIME_WAIT") if n % 5 == 0 else ""
        out.write(f"{time.strftime('%H:%M:%S')},{int(now)},{a[0]},{a[1]},{a[2]},{b[0]},{b[1]},{b[2]},{tw}\n")
        n += 1
        nxt += 1.0
        time.sleep(max(0.0, nxt - time.time()))


if __name__ == "__main__":
    main()
