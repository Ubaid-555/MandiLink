"""MandiLink MVP: fresh-produce price comparison and ordering demo."""
from __future__ import annotations

import os
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, render_template, request
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest

VERSION_FILE = Path(__file__).resolve().parent.parent / "VERSION"
APP_VERSION = os.getenv("APP_VERSION") or (VERSION_FILE.read_text(encoding="utf-8").strip() if VERSION_FILE.exists() else "v1.0.0")
DB_PATH = os.getenv("DB_PATH", str(Path(__file__).resolve().parent.parent / "data" / "mandilink.db"))

HTTP_REQUESTS = Counter(
    "mandilink_http_requests_total",
    "Total HTTP requests handled by MandiLink",
    ["method", "endpoint", "status"],
)
HTTP_DURATION = Histogram(
    "mandilink_http_request_duration_seconds",
    "HTTP request duration in seconds",
    ["method", "endpoint"],
    buckets=(0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5),
)
ORDERS_CREATED = Counter("mandilink_orders_created_total", "Number of orders created")
PRICE_UPDATES = Counter("mandilink_supplier_price_updates_total", "Supplier price updates submitted")

SEED_PRODUCTS = [
    ("Tomato", "Vegetables", "kg"),
    ("Potato", "Vegetables", "kg"),
    ("Onion", "Vegetables", "kg"),
    ("Banana", "Fruits", "dozen"),
    ("Apple", "Fruits", "kg"),
    ("Mango", "Fruits", "kg"),
]
SEED_SUPPLIERS = [
    ("Raja Fresh Mandi", "Raja Bazaar, Rawalpindi", 4.7),
    ("Fresh Basket Suppliers", "Pirwadhai, Rawalpindi", 4.5),
    ("Al-Madina Produce", "I-14, Islamabad", 4.3),
]
SEED_OFFERS = [
    ("Tomato", "Raja Fresh Mandi", 120.0, "A Grade"),
    ("Tomato", "Fresh Basket Suppliers", 110.0, "B Grade"),
    ("Tomato", "Al-Madina Produce", 125.0, "A Grade"),
    ("Potato", "Raja Fresh Mandi", 85.0, "A Grade"),
    ("Potato", "Fresh Basket Suppliers", 80.0, "A Grade"),
    ("Potato", "Al-Madina Produce", 88.0, "A Grade"),
    ("Onion", "Raja Fresh Mandi", 95.0, "A Grade"),
    ("Onion", "Fresh Basket Suppliers", 90.0, "B Grade"),
    ("Onion", "Al-Madina Produce", 98.0, "A Grade"),
    ("Banana", "Raja Fresh Mandi", 180.0, "A Grade"),
    ("Banana", "Fresh Basket Suppliers", 175.0, "A Grade"),
    ("Banana", "Al-Madina Produce", 190.0, "A Grade"),
    ("Apple", "Raja Fresh Mandi", 320.0, "A Grade"),
    ("Apple", "Fresh Basket Suppliers", 300.0, "B Grade"),
    ("Apple", "Al-Madina Produce", 335.0, "A Grade"),
    ("Mango", "Raja Fresh Mandi", 260.0, "A Grade"),
    ("Mango", "Fresh Basket Suppliers", 245.0, "A Grade"),
    ("Mango", "Al-Madina Produce", 270.0, "A Grade"),
]


def get_db() -> sqlite3.Connection:
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


@contextmanager
def db_session():
    connection = get_db()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db() -> None:
    with db_session() as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                category TEXT NOT NULL,
                unit TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS suppliers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                location TEXT NOT NULL,
                rating REAL NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS offers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL REFERENCES products(id),
                supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
                price REAL NOT NULL CHECK(price > 0),
                quality TEXT NOT NULL DEFAULT 'Standard',
                updated_at TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(product_id, supplier_id)
            );
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                retailer_name TEXT NOT NULL,
                product_id INTEGER NOT NULL REFERENCES products(id),
                supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
                quantity REAL NOT NULL CHECK(quantity > 0),
                unit_price REAL NOT NULL,
                total REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'Received',
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            """
        )
        for name, category, unit in SEED_PRODUCTS:
            db.execute("INSERT OR IGNORE INTO products(name, category, unit) VALUES (?, ?, ?)", (name, category, unit))
        for name, location, rating in SEED_SUPPLIERS:
            db.execute("INSERT OR IGNORE INTO suppliers(name, location, rating) VALUES (?, ?, ?)", (name, location, rating))
        for product, supplier, price, quality in SEED_OFFERS:
            db.execute(
                """INSERT OR IGNORE INTO offers(product_id, supplier_id, price, quality)
                   VALUES ((SELECT id FROM products WHERE name=?),
                           (SELECT id FROM suppliers WHERE name=?), ?, ?)""",
                (product, supplier, price, quality),
            )


def offer_rows(db: sqlite3.Connection, product_id: int | None = None) -> list[dict[str, Any]]:
    query = """
        SELECT o.id, p.id AS product_id, p.name AS product, p.category, p.unit,
               s.id AS supplier_id, s.name AS supplier, s.location, s.rating,
               o.price, o.quality, o.updated_at
        FROM offers o
        JOIN products p ON p.id=o.product_id
        JOIN suppliers s ON s.id=o.supplier_id
    """
    params: tuple[Any, ...] = ()
    if product_id is not None:
        query += " WHERE p.id=?"
        params = (product_id,)
    query += " ORDER BY p.name, o.price ASC"
    return [dict(row) for row in db.execute(query, params).fetchall()]


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    app = Flask(__name__, template_folder="templates", static_folder="static")
    app.config.update(SECRET_KEY=os.getenv("APP_SECRET_KEY", "local-development-only-change-me"))
    if test_config:
        app.config.update(test_config)
        global DB_PATH
        DB_PATH = app.config.get("DATABASE", DB_PATH)
    init_db()

    @app.before_request
    def start_timer() -> None:
        request.environ["mandilink_started_at"] = time.perf_counter()

    @app.after_request
    def record_metrics(response):
        endpoint = request.endpoint or "unmatched"
        if endpoint != "metrics":
            HTTP_REQUESTS.labels(request.method, endpoint, str(response.status_code)).inc()
            started = request.environ.get("mandilink_started_at")
            if started is not None:
                HTTP_DURATION.labels(request.method, endpoint).observe(time.perf_counter() - started)
        response.headers["X-App-Version"] = APP_VERSION
        return response

    @app.get("/")
    def home():
        return render_template("index.html", version=APP_VERSION)

    @app.get("/retailer")
    def retailer_portal():
        return render_template("retailer.html", version=APP_VERSION)

    @app.get("/supplier")
    def supplier_portal():
        return render_template("supplier.html", version=APP_VERSION)

    @app.get("/health")
    def health():
        try:
            with db_session() as db:
                db.execute("SELECT 1").fetchone()
            return jsonify(status="healthy", version=APP_VERSION), 200
        except sqlite3.Error:
            return jsonify(status="unhealthy", version=APP_VERSION), 503

    @app.get("/metrics")
    def metrics():
        return generate_latest(), 200, {"Content-Type": CONTENT_TYPE_LATEST}

    @app.get("/api/products")
    def products():
        with db_session() as db:
            rows = db.execute("SELECT id, name, category, unit FROM products ORDER BY category, name").fetchall()
        return jsonify([dict(row) for row in rows])

    @app.get("/api/suppliers")
    def suppliers():
        with db_session() as db:
            rows = db.execute("SELECT id, name, location, rating FROM suppliers ORDER BY rating DESC").fetchall()
        return jsonify([dict(row) for row in rows])

    @app.get("/api/prices")
    def prices():
        raw_product_id = request.args.get("product_id")
        product_id = int(raw_product_id) if raw_product_id and raw_product_id.isdigit() else None
        with db_session() as db:
            return jsonify(offer_rows(db, product_id))

    @app.post("/api/prices")
    def update_price():
        data = request.get_json(silent=True) or request.form
        try:
            product_id = int(data.get("product_id", ""))
            supplier_id = int(data.get("supplier_id", ""))
            price = float(data.get("price", ""))
            quality = str(data.get("quality", "Standard")).strip()[:40]
            if price <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return jsonify(error="Valid product, supplier and positive price are required."), 400
        with db_session() as db:
            product = db.execute("SELECT id FROM products WHERE id=?", (product_id,)).fetchone()
            supplier = db.execute("SELECT id FROM suppliers WHERE id=?", (supplier_id,)).fetchone()
            if not product or not supplier:
                return jsonify(error="Product or supplier not found."), 404
            db.execute(
                """INSERT INTO offers(product_id, supplier_id, price, quality, updated_at)
                   VALUES (?, ?, ?, ?, datetime('now'))
                   ON CONFLICT(product_id, supplier_id) DO UPDATE SET
                     price=excluded.price, quality=excluded.quality, updated_at=datetime('now')""",
                (product_id, supplier_id, price, quality or "Standard"),
            )
        PRICE_UPDATES.inc()
        return jsonify(message="Supplier price updated successfully."), 201

    @app.post("/api/orders")
    def place_order():
        data = request.get_json(silent=True) or request.form
        retailer = str(data.get("retailer_name", "")).strip()[:80]
        try:
            product_id = int(data.get("product_id", ""))
            supplier_id = int(data.get("supplier_id", ""))
            quantity = float(data.get("quantity", ""))
            if not retailer or quantity <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return jsonify(error="Retailer name, product, supplier and positive quantity are required."), 400
        with db_session() as db:
            offer = db.execute(
                "SELECT price FROM offers WHERE product_id=? AND supplier_id=?",
                (product_id, supplier_id),
            ).fetchone()
            if not offer:
                return jsonify(error="No price is available for this supplier and product."), 404
            unit_price = float(offer["price"])
            total = round(unit_price * quantity, 2)
            cursor = db.execute(
                """INSERT INTO orders(retailer_name, product_id, supplier_id, quantity, unit_price, total)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (retailer, product_id, supplier_id, quantity, unit_price, total),
            )
            order_id = cursor.lastrowid
        ORDERS_CREATED.inc()
        return jsonify(message="Order placed successfully.", order_id=order_id, total=total, status="Received"), 201

    @app.get("/api/stats")
    def stats():
        with db_session() as db:
            order_count = db.execute("SELECT COUNT(*) AS total FROM orders").fetchone()["total"]
        return jsonify(order_count=order_count)

    @app.get("/api/orders")
    def orders():
        with db_session() as db:
            rows = db.execute(
                """SELECT o.id, o.retailer_name, p.name AS product, s.name AS supplier,
                          o.quantity, p.unit, o.unit_price, o.total, o.status, o.created_at
                   FROM orders o JOIN products p ON p.id=o.product_id
                   JOIN suppliers s ON s.id=o.supplier_id ORDER BY o.id DESC LIMIT 20"""
            ).fetchall()
        return jsonify([dict(row) for row in rows])

    @app.errorhandler(404)
    def not_found(_error):
        if request.path.startswith("/api/"):
            return jsonify(error="Resource not found."), 404
        return "Page not found", 404

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8080")))
