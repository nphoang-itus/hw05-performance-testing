#!/usr/bin/env python3
"""Seed a FRESH EShop backend with load-test data and write the JMeter CSV inputs.

The backend reseeds its DB on every start, so run this right after scripts/start-sut.sh
(scripts/prepare-run.sh does both). The CSVs are regenerated from what the server really
stored (product ids, names, prices), not from what this script intended to send.

Outputs (default ./data):
  users.csv     email,password                                      2000 rows  (auth-heavy)
  lockout.csv   email,password,wrong_password                       20 rows    (lockout probe)
  browse.csv    keyword1,product_id1,keyword2,product_id2           500 rows   (read-heavy)
  order.csv     cart_product_id,cart_name,cart_price,quantity,
                total_amount,shipping_address                       500 rows   (transactional)

Usage: python3 scripts/seed_data.py [--base http://localhost:3000] [--out data] [--force]
                                    [--group all|read-heavy]

--group read-heavy seeds only the 500 products and writes only browse.csv (no users, no
lockout accounts, no order.csv). The random stream is kept identical to --group all, so the
browse.csv it writes is byte-identical to the one from a full seed. Verify it afterwards with
scripts/verify_browse.py.
"""
import argparse
import csv
import json
import os
import random
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

SEED = 20261120
N_USERS = 2000
N_LOCK = 20
N_PRODUCTS = 500
N_ROWS = 500
PASSWORD = "Perf1234!"
LOCK_PASSWORD = "Lock1234!"
WRONG_PASSWORD = "WrongPass1!"

PHONES = [
    ("iPhone", ["13", "14", "15", "15 Pro", "15 Pro Max"]),
    ("Samsung Galaxy", ["S23", "S24", "S24 Ultra", "A54", "Z Flip5"]),
    ("Xiaomi", ["13T", "14", "Redmi Note 13", "Poco X6"]),
    ("Oppo", ["Reno11", "Find X7", "A78"]),
]
LAPTOPS = [
    ("MacBook Air", ["M1", "M2", "M3"]),
    ("MacBook Pro", ["M3", "M3 Pro"]),
    ("Dell XPS", ["13", "15"]),
    ("Asus ROG", ["Zephyrus G14", "Strix G16"]),
    ("Lenovo ThinkPad", ["X1 Carbon", "T14"]),
    ("HP Pavilion", ["14", "15"]),
]
ACCESSORIES = [
    ("AirPods", ["Pro 2", "3", "Max"]),
    ("Keychron", ["K2 Keyboard", "Q1 Keyboard"]),
    ("Logitech", ["MX Master 3S Mouse", "G Pro Keyboard", "C920 Webcam"]),
    ("Anker", ["20000mAh Power Bank", "65W Charger", "USB-C Cable"]),
    ("Sony", ["WH-1000XM5 Headphone", "WF-1000XM5 Earbuds"]),
    ("Samsung", ["25W Charger", "Galaxy Buds2 Earbuds"]),
]
STORAGE = ["128GB", "256GB", "512GB"]
RAM = ["8GB", "16GB", "32GB"]
COLORS = ["Black", "White", "Blue", "Silver", "Titanium"]
VARIANTS = ["Standard", "Lite", "Plus", "Edition 2023", "Edition 2024"]  # accessories have few base names
CANDIDATE_KEYWORDS = [
    "iphone", "samsung", "xiaomi", "oppo", "macbook", "dell", "asus", "lenovo", "hp",
    "airpods", "keychron", "logitech", "anker", "sony", "keyboard", "mouse", "charger",
    "earbuds", "headphone", "webcam", "cable", "ultra", "titanium", "silver", "blue",
    "128gb", "256gb", "512gb", "16gb", "32gb", "pro", "black", "white",
]
STREETS = ["Nguyen Hue", "Le Loi", "Tran Hung Dao", "Hai Ba Trung", "Vo Van Tan", "Cach Mang Thang Tam",
           "Pasteur", "Dien Bien Phu", "Ly Thuong Kiet", "Nguyen Trai"]
DISTRICTS = ["District 1", "District 3", "District 5", "District 7", "Binh Thanh", "Phu Nhuan", "Thu Duc"]


def call(base, method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(base + path, data=data, method=method,
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace")


def build_catalog(rng):
    items = []
    seen = set()

    def add(category_id, brand, model, extra, lo, hi):
        name = f"{brand} {model} {extra}".strip()
        if name in seen:
            return
        seen.add(name)
        price = rng.randrange(lo, hi, 10000)
        items.append({
            "name": name, "price": price, "category_id": category_id,
            "description": f"{name} - demo product for performance testing",
            "imageUrl": "https://placehold.co/300x300/png?text=" + urllib.parse.quote(name),
        })

    attempts = 0
    while len(items) < N_PRODUCTS and attempts < 200000:
        attempts += 1
        n = len(items)
        if n < 200:  # phones
            brand, models = rng.choice(PHONES)
            add(1, brand, rng.choice(models), f"{rng.choice(STORAGE)} {rng.choice(COLORS)}", 5_000_000, 45_000_000)
        elif n < 350:  # laptops
            brand, models = rng.choice(LAPTOPS)
            add(2, brand, rng.choice(models), f"{rng.choice(RAM)} {rng.choice(STORAGE)} {rng.choice(COLORS)}",
                15_000_000, 70_000_000)
        else:  # accessories
            brand, models = rng.choice(ACCESSORIES)
            add(3, brand, rng.choice(models), f"{rng.choice(COLORS)} {rng.choice(VARIANTS)}", 200_000, 9_000_000)
    if len(items) < N_PRODUCTS:
        sys.exit(f"could not build {N_PRODUCTS} unique product names (got {len(items)})")
    return items


def write_csv(path, header, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)
    print(f"  wrote {path} ({len(rows)} rows)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://localhost:3000")
    ap.add_argument("--out", default="data")
    ap.add_argument("--force", action="store_true", help="seed even if the DB does not look fresh")
    ap.add_argument("--group", choices=["all", "read-heavy"], default="all",
                    help="read-heavy: products + browse.csv only (default: everything)")
    args = ap.parse_args()
    full = args.group == "all"
    rng = random.Random(SEED)
    os.makedirs(args.out, exist_ok=True)

    status, products = call(args.base, "GET", "/api/products")
    if status != 200:
        sys.exit(f"backend not reachable at {args.base} (HTTP {status}); run scripts/start-sut.sh")
    if len(products) != 5 and not args.force:
        sys.exit(f"DB is not fresh ({len(products)} products, expected 5). Restart the backend "
                 f"(scripts/start-sut.sh) or pass --force. Registering twice creates duplicate emails.")

    # 1. products: sequential, so ids are assigned in a predictable order
    print(f"seeding {N_PRODUCTS} products ...")
    for item in build_catalog(rng):
        s, r = call(args.base, "POST", "/api/products", item)
        if s != 200:
            sys.exit(f"product insert failed: HTTP {s} {r}")

    # 2. users + lockout users (only for the full seed; the lists are still built so the
    #    random stream below stays the same in both modes)
    if full:
        print(f"seeding {N_USERS} users and {N_LOCK} lockout users ...")
    users = [(f"perf{i:04d}@eshop.test", PASSWORD) for i in range(1, N_USERS + 1)]
    locks = [(f"lock{i:04d}@eshop.test", LOCK_PASSWORD, WRONG_PASSWORD) for i in range(1, N_LOCK + 1)]

    def register(u):
        s, r = call(args.base, "POST", "/api/register",
                    {"name": u[0].split("@")[0], "email": u[0], "password": u[1]})
        return s

    if full:
        with ThreadPoolExecutor(max_workers=8) as ex:
            codes = list(ex.map(register, users + [(e, p) for e, p, _ in locks]))
        bad = [c for c in codes if c != 200]
        if bad:
            sys.exit(f"{len(bad)} registrations failed (first status {bad[0]})")

    # 3. read back what the server really stored
    s, stored = call(args.base, "GET", "/api/products")
    if s != 200 or len(stored) != 5 + N_PRODUCTS:
        sys.exit(f"expected {5 + N_PRODUCTS} products after seeding, got {len(stored) if s == 200 else s}")
    by_id = {p["id"]: p for p in stored}
    ids = sorted(by_id)
    cart_ids = [i for i in ids if i > 5]  # seeded ids 1-5 contain non-ASCII names; use ours for the cart

    # 4. keywords that match a useful number of products (checked against the server, not locally)
    keywords = []
    for kw in CANDIDATE_KEYWORDS:
        s, hits = call(args.base, "GET", "/api/products?search=" + urllib.parse.quote(kw))
        if s == 200 and 5 <= len(hits) <= 80:
            keywords.append(kw)
    if len(keywords) < 15:
        sys.exit(f"only {len(keywords)} usable keywords; adjust CANDIDATE_KEYWORDS")
    print(f"  {len(keywords)} keywords with 5-80 hits: {', '.join(keywords)}")

    # 5. spot-check logins
    check_accounts = rng.sample(users, 20) + [(e, p) for e, p, _ in rng.sample(locks, 3)]  # always draw
    if full:
        for email, password in check_accounts:
            s, r = call(args.base, "POST", "/api/login", {"email": email, "password": password})
            if s != 200 or "token" not in r:
                sys.exit(f"login check failed for {email}: HTTP {s}")
        print("  login spot-check OK (23 accounts)")

    # 6. CSVs
    print(f"writing CSVs to {args.out}/ ...")
    if full:
        write_csv(f"{args.out}/users.csv", ["email", "password"], users)
        write_csv(f"{args.out}/lockout.csv", ["email", "password", "wrong_password"], locks)
    write_csv(f"{args.out}/browse.csv", ["keyword1", "product_id1", "keyword2", "product_id2"],
              [(rng.choice(keywords), rng.choice(ids), rng.choice(keywords), rng.choice(ids)) for _ in range(N_ROWS)])
    if not full:
        print("done (read-heavy only; run scripts/verify_browse.py next)")
        return
    orders = []
    for _ in range(N_ROWS):
        pid = rng.choice(cart_ids)
        p = by_id[pid]
        qty = rng.randint(1, 3)
        address = f"{rng.randint(1, 300)} {rng.choice(STREETS)} St {rng.choice(DISTRICTS)} HCMC"
        orders.append((pid, p["name"], p["price"], qty, p["price"] * qty, address))
    write_csv(f"{args.out}/order.csv",
              ["cart_product_id", "cart_name", "cart_price", "quantity", "total_amount", "shipping_address"], orders)
    print("done")


if __name__ == "__main__":
    main()
