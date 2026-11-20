#!/usr/bin/env python3
"""Sample CPU / RSS / threads of the backend (node) and JMeter (java) once per second, plus TIME_WAIT count.

  python3 scripts/monitor.py <out.csv>      # runs until SIGTERM/SIGINT

macOS has no psutil here, so each sample is `top -l 2 -pid N` (the 2nd sample carries a real CPU delta).
Columns: time,epoch,node_cpu,node_mem_mb,node_ps_rss_mb,node_threads,java_cpu,java_mem_mb,java_ps_rss_mb,java_threads,time_wait
mem = top's RSIZE (macOS compresses memory, so it runs lower); ps_rss = `ps -o rss` (what earlier notes used). Track both.
CPU is % of ONE core (top convention), so >100 is possible for java.
"""
import re, signal, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

stop = False
signal.signal(signal.SIGTERM, lambda *_: globals().update(stop=True))
signal.signal(signal.SIGINT, lambda *_: globals().update(stop=True))


def sh(cmd):
    return subprocess.run(cmd, shell=True, capture_output=True, text=True).stdout.strip()


def to_mb(tok):
    m = re.match(r"([\d.]+)([KMG]?)", tok)
    if not m:
        return ""
    v = float(m.group(1)); u = m.group(2)
    return round(v * {"K": 1 / 1024, "M": 1, "G": 1024, "": 1 / 1048576}[u], 1)


def top(pid):
    if not pid:
        return ("", "", "", "")
    out = sh(f"top -pid {pid} -l 2 -s 1 -stats pid,cpu,rsize,threads | tail -1").split()
    if len(out) < 4 or out[0] != str(pid):
        return ("", "", "", "")
    rss = sh(f"ps -o rss= -p {pid}")
    return (out[1], to_mb(out[2]), round(int(rss) / 1024, 1) if rss.isdigit() else "", re.sub(r"\D.*", "", out[3]))


def main():
    out = open(sys.argv[1], "w", buffering=1)
    out.write("time,epoch,node_cpu,node_mem_mb,node_ps_rss_mb,node_threads,java_cpu,java_mem_mb,java_ps_rss_mb,java_threads,time_wait\n")
    ex = ThreadPoolExecutor(2)
    n = 0
    while not stop:
        node = sh("lsof -tiTCP:3000 -sTCP:LISTEN | head -1")
        java = sh("pgrep -f ApacheJMeter.jar | head -1")
        a, b = ex.submit(top, node), ex.submit(top, java)
        tw = sh("netstat -an -p tcp | grep -c TIME_WAIT") if n % 5 == 0 else ""
        a, b = a.result(), b.result()
        out.write(f"{time.strftime('%H:%M:%S')},{int(time.time())},{a[0]},{a[1]},{a[2]},{a[3]},{b[0]},{b[1]},{b[2]},{b[3]},{tw}\n")
        n += 1


if __name__ == "__main__":
    main()
