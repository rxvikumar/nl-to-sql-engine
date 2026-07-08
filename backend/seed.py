"""
seed.py — Database creation and Faker-based seed script.

Run this once (or whenever you want to reset the database):
    cd backend
    python seed.py

What it does:
  1. Creates the ecommerce.db SQLite file (or replaces it)
  2. Creates all four tables with proper foreign key constraints
  3. Seeds with realistic fake data using the Faker library:
       - 50 customers
       - 60 products (10 per category × 6 categories)
       - 80 orders spread across customers
       - 150+ order_items referencing valid orders and products

Design note on unit_price:
    order_items.unit_price is a SNAPSHOT of the price at the time of order.
    This is intentional — product prices can change over time, but a
    historical order record must preserve the price the customer actually paid.
    This is standard e-commerce data modeling.
"""

import sqlite3
import random
from datetime import timedelta
from pathlib import Path
from faker import Faker

fake = Faker()
random.seed(42)
Faker.seed(42)

DB_PATH = Path(__file__).parent / "ecommerce.db"

# ---------------------------------------------------------------------------
# Product categories and sample names
# ---------------------------------------------------------------------------

CATEGORIES = {
    "Electronics": [
        "Wireless Earbuds", "Bluetooth Speaker", "USB-C Hub", "Mechanical Keyboard",
        "Gaming Mouse", "4K Webcam", "Portable SSD", "Smart Watch", "LED Desk Lamp",
        "Noise-Cancelling Headphones",
    ],
    "Clothing": [
        "Classic Denim Jacket", "Cotton Crew T-Shirt", "Slim Fit Chinos",
        "Running Hoodie", "Woolen Beanie", "Leather Belt", "Formal Oxford Shirt",
        "Cargo Shorts", "Sports Socks 6-Pack", "Rain Jacket",
    ],
    "Books": [
        "Clean Code", "Designing Data-Intensive Applications", "The Pragmatic Programmer",
        "Atomic Habits", "Deep Work", "System Design Interview", "Cracking the Coding Interview",
        "The Art of War", "Thinking, Fast and Slow", "Python Crash Course",
    ],
    "Home & Kitchen": [
        "Stainless Steel Water Bottle", "Bamboo Cutting Board", "Cast Iron Skillet",
        "French Press Coffee Maker", "Digital Kitchen Scale", "Ceramic Knife Set",
        "Silicone Spatula Set", "Meal Prep Containers 10-Pack", "Electric Kettle",
        "Non-Stick Frying Pan",
    ],
    "Sports & Outdoors": [
        "Yoga Mat", "Resistance Bands Set", "Adjustable Dumbbell", "Jump Rope",
        "Foam Roller", "Hiking Backpack 40L", "Running Water Belt", "Pull-Up Bar",
        "Gym Gloves", "Cycling Helmet",
    ],
    "Beauty & Personal Care": [
        "Vitamin C Serum", "Hyaluronic Acid Moisturiser", "Electric Toothbrush",
        "Beard Grooming Kit", "Natural Lip Balm 4-Pack", "Charcoal Face Mask",
        "Hair Diffuser Attachment", "Sunscreen SPF 50", "Glycolic Acid Toner",
        "Derma Roller Kit",
    ],
}

ORDER_STATUSES = ["pending", "shipped", "delivered", "cancelled"]
STATUS_WEIGHTS = [0.10, 0.20, 0.60, 0.10]  # most orders are delivered


# ---------------------------------------------------------------------------
# Schema creation
# ---------------------------------------------------------------------------

CREATE_TABLES_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS customers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL UNIQUE,
    city        TEXT    NOT NULL,
    signup_date TEXT    NOT NULL   -- stored as ISO-8601 string (YYYY-MM-DD)
);

CREATE TABLE IF NOT EXISTS products (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT    NOT NULL,
    category       TEXT    NOT NULL,
    price          REAL    NOT NULL,
    stock_quantity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    order_date  TEXT    NOT NULL,
    status      TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id    INTEGER NOT NULL REFERENCES orders(id),
    product_id  INTEGER NOT NULL REFERENCES products(id),
    quantity    INTEGER NOT NULL,
    unit_price  REAL    NOT NULL   -- snapshot of price at time of order
);
"""


def create_tables(conn: sqlite3.Connection) -> None:
    conn.executescript(CREATE_TABLES_SQL)
    conn.commit()
    print("[OK] Tables created.")


# ---------------------------------------------------------------------------
# Seed helpers
# ---------------------------------------------------------------------------

def seed_customers(conn: sqlite3.Connection, n: int = 50) -> list[int]:
    """Insert n customers and return their generated IDs."""
    emails_used: set[str] = set()
    rows = []
    while len(rows) < n:
        email = fake.email()
        if email in emails_used:
            continue
        emails_used.add(email)
        signup = fake.date_between(start_date="-3y", end_date="-1d")
        rows.append((
            fake.name(),
            email,
            fake.city(),
            signup.isoformat(),
        ))

    conn.executemany(
        "INSERT INTO customers (name, email, city, signup_date) VALUES (?, ?, ?, ?)",
        rows,
    )
    conn.commit()

    cursor = conn.execute("SELECT id FROM customers ORDER BY id")
    ids = [row[0] for row in cursor.fetchall()]
    print(f"[OK] Seeded {len(ids)} customers.")
    return ids


def seed_products(conn: sqlite3.Connection) -> list[int]:
    """Insert one product per name in each category."""
    rows = []
    for category, names in CATEGORIES.items():
        for name in names:
            price = round(random.uniform(4.99, 299.99), 2)
            stock = random.randint(0, 500)
            rows.append((name, category, price, stock))

    conn.executemany(
        "INSERT INTO products (name, category, price, stock_quantity) VALUES (?, ?, ?, ?)",
        rows,
    )
    conn.commit()

    cursor = conn.execute("SELECT id FROM products ORDER BY id")
    ids = [row[0] for row in cursor.fetchall()]
    print(f"[OK] Seeded {len(ids)} products.")
    return ids


def seed_orders(
    conn: sqlite3.Connection,
    customer_ids: list[int],
    n: int = 80,
) -> list[int]:
    """Insert n orders distributed across customers."""
    rows = []
    for _ in range(n):
        customer_id = random.choice(customer_ids)
        order_date = fake.date_between(start_date="-2y", end_date="-1d")
        status = random.choices(ORDER_STATUSES, weights=STATUS_WEIGHTS, k=1)[0]
        rows.append((customer_id, order_date.isoformat(), status))

    conn.executemany(
        "INSERT INTO orders (customer_id, order_date, status) VALUES (?, ?, ?)",
        rows,
    )
    conn.commit()

    cursor = conn.execute("SELECT id FROM orders ORDER BY id")
    ids = [row[0] for row in cursor.fetchall()]
    print(f"[OK] Seeded {len(ids)} orders.")
    return ids


def seed_order_items(
    conn: sqlite3.Connection,
    order_ids: list[int],
    product_ids: list[int],
) -> None:
    """
    Insert 2–4 items per order, each referencing a real product.
    unit_price is set to the product's current price as a snapshot — in a
    real system this would be the price at purchase time, which may differ
    from the current price if prices have been updated since.
    """
    # Build a price lookup so unit_price is the product's actual price
    cursor = conn.execute("SELECT id, price FROM products")
    price_map = {row[0]: row[1] for row in cursor.fetchall()}

    rows = []
    for order_id in order_ids:
        # Pick 2–4 distinct products for this order
        n_items = random.randint(2, 4)
        chosen_products = random.sample(product_ids, k=min(n_items, len(product_ids)))
        for product_id in chosen_products:
            quantity = random.randint(1, 5)
            unit_price = price_map[product_id]
            rows.append((order_id, product_id, quantity, unit_price))

    conn.executemany(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
        rows,
    )
    conn.commit()
    print(f"[OK] Seeded {len(rows)} order_items.")


# ---------------------------------------------------------------------------
# Sample row printer (for verification)
# ---------------------------------------------------------------------------

def print_sample_rows(conn: sqlite3.Connection) -> None:
    conn.row_factory = sqlite3.Row
    tables = ["customers", "products", "orders", "order_items"]
    for table in tables:
        print(f"\n--- {table} (first 3 rows) ---")
        cursor = conn.execute(f"SELECT * FROM {table} LIMIT 3")
        rows = cursor.fetchall()
        if rows:
            print("  " + " | ".join(rows[0].keys()))
            for row in rows:
                print("  " + " | ".join(str(v) for v in list(row)))

    # Also show counts
    print("\n--- Row counts ---")
    for table in tables:
        cursor = conn.execute(f"SELECT COUNT(*) FROM {table}")
        count = cursor.fetchone()[0]
        print(f"  {table}: {count} rows")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    # Remove existing database so seeds are idempotent (run again = clean slate)
    if DB_PATH.exists():
        DB_PATH.unlink()
        print(f"[OK] Removed existing database: {DB_PATH.name}")

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")

    try:
        create_tables(conn)
        customer_ids = seed_customers(conn, n=50)
        product_ids = seed_products(conn)
        order_ids = seed_orders(conn, customer_ids, n=80)
        seed_order_items(conn, order_ids, product_ids)
        print_sample_rows(conn)
        print(f"\n[DONE] Database seeded successfully: {DB_PATH}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
