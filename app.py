import json
import os
import re
import secrets
import sqlite3
import urllib.request
import urllib.error
from pathlib import Path
from urllib.parse import urlparse

from flask import Flask, abort, jsonify, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
INSTANCE_DIR = Path(os.environ.get("INSTANCE_DIR", BASE_DIR / "instance"))
INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
DATABASE_PATH = os.environ.get("DATABASE_PATH", str(INSTANCE_DIR / "internetisgames12.sqlite3"))
app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
app.config["MAX_CONTENT_LENGTH"] = 120 * 1024


def db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS user_saves (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            data TEXT NOT NULL DEFAULT '{}',
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS friendships (
            user_a INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            user_b INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(user_a, user_b)
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS community_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS tournament_scores (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            event_key TEXT NOT NULL,
            score INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(user_id, event_key)
        )""")


init_db()


def load_games():
    try:
        with (BASE_DIR / "games.json").open(encoding="utf-8") as f:
            games = json.load(f)
    except (OSError, json.JSONDecodeError):
        app.logger.exception("Could not load games.json")
        return []
    if not isinstance(games, list):
        return []
    result = []
    for game in games:
        if not isinstance(game, dict):
            continue
        game_id = str(game.get("game_id", ""))
        if not re.fullmatch(r"[0-9]{1,20}", game_id):
            continue
        result.append({
            "name": str(game.get("name", "Untitled"))[:80],
            "game_id": game_id,
            "category": str(game.get("category", "Other"))[:40],
            "description": str(game.get("description", ""))[:200],
            "icon": str(game.get("icon", "🎮"))[:8],
        })
    return result


def safe_next(value, fallback="/hub"):
    if value and value.startswith("/") and not value.startswith("//"):
        return value
    return fallback


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; "
        "base-uri 'self'; frame-ancestors 'self'"
    )
    return response


@app.route("/")
def home():
    games = load_games()
    categories = sorted({g["category"] for g in games})
    return render_template("index.html", games=games, categories=categories)


@app.route("/arcade")
def arcade():
    return render_template("arcade.html")


@app.route("/hub")
def software_hub():
    return render_template("hub.html")


@app.route("/os")
def cart3r_os():
    return render_template("cart3r_os.html")



@app.route("/account", methods=["GET", "POST"])
def account():
    mode = request.args.get("mode", "login")
    next_url = safe_next(request.values.get("next"), "/hub")
    error = ""
    if request.method == "POST":
        mode = request.form.get("mode", "login")
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        if not re.fullmatch(r"[A-Za-z0-9_]{3,20}", username):
            error = "Username must be 3–20 characters: letters, numbers, or underscores."
        elif len(password) < 8 or len(password) > 128:
            error = "Password must be between 8 and 128 characters."
        else:
            with db() as conn:
                user = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
                if mode == "register":
                    if user:
                        error = "That username is already taken. Try another."
                    else:
                        cur = conn.execute(
                            "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                            (username, generate_password_hash(password))
                        )
                        user_id = cur.lastrowid
                        conn.execute("INSERT INTO user_saves (user_id, data) VALUES (?, '{}')", (user_id,))
                        session.clear()
                        session["user_id"] = user_id
                        session["username"] = username
                        return redirect(next_url)
                elif user and check_password_hash(user["password_hash"], password):
                    session.clear()
                    session["user_id"] = user["id"]
                    session["username"] = user["username"]
                    return redirect(next_url)
                else:
                    error = "Username or password is incorrect."
    return render_template("account.html", mode=mode, error=error, next_url=next_url)


@app.post("/logout")
def logout():
    session.clear()
    return redirect("/")


@app.get("/api/saves")
def get_saves():
    if "user_id" not in session:
        return jsonify({"error": "Please log in."}), 401
    with db() as conn:
        row = conn.execute("SELECT data FROM user_saves WHERE user_id = ?", (session["user_id"],)).fetchone()
    try:
        data = json.loads(row["data"]) if row else {}
    except (TypeError, json.JSONDecodeError):
        data = {}
    return jsonify({"saves": data})


@app.put("/api/saves")
def put_saves():
    if "user_id" not in session:
        return jsonify({"error": "Please log in."}), 401
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get("saves"), dict):
        return jsonify({"error": "Invalid save data."}), 400
    saves = payload["saves"]
    if len(json.dumps(saves, ensure_ascii=False)) > 100_000:
        return jsonify({"error": "Save data is too large."}), 413
    safe_saves = {str(k): v for k, v in saves.items()
                  if isinstance(k, str) and (k.startswith("iig12_") or k.startswith("iig-"))}
    with db() as conn:
        conn.execute("""INSERT INTO user_saves (user_id, data, updated_at)
            VALUES (?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=CURRENT_TIMESTAMP""",
            (session["user_id"], json.dumps(safe_saves, ensure_ascii=False)))
    return jsonify({"ok": True})



@app.get("/api/leaderboard")
def leaderboard():
    """Return only public gamer stats; never expose passwords or private save contents."""
    rows = []
    with db() as conn:
        records = conn.execute(
            "SELECT users.username, user_saves.data FROM users "
            "LEFT JOIN user_saves ON users.id = user_saves.user_id"
        ).fetchall()
    for record in records:
        try:
            saves = json.loads(record["data"] or "{}")
            raw_profile = saves.get("iig12_hub_profile", "{}")
            profile = json.loads(raw_profile) if isinstance(raw_profile, str) else raw_profile
            if not isinstance(profile, dict):
                profile = {}
        except (TypeError, ValueError, json.JSONDecodeError):
            profile = {}
        try:
            xp = max(0, min(10000000, int(profile.get("xp", 0) or 0)))
        except (TypeError, ValueError):
            xp = 0
        rows.append({
            "username": str(profile.get("tag") or record["username"])[:20],
            "level": 1 + xp // 100,
            "xp": xp,
            "avatar": str(profile.get("avatar") or "👾")[:8],
        })
    rows.sort(key=lambda item: (item["xp"], item["level"]), reverse=True)
    return jsonify({"players": rows[:50]})



@app.get("/api/admin/overview")
def admin_overview():
    uid=session.get("user_id")
    admin_name=os.environ.get("ADMIN_USERNAME","").strip().lower()
    if not uid or not admin_name or str(session.get("username","")).lower()!=admin_name:
        return jsonify({"error":"Admin access is not enabled for this account."}),403
    with db() as conn:
        users=conn.execute("SELECT COUNT(*) AS n FROM users").fetchone()["n"]
        friends=conn.execute("SELECT COUNT(*) AS n FROM friendships WHERE status='accepted'").fetchone()["n"]
        messages=conn.execute("SELECT COUNT(*) AS n FROM community_messages").fetchone()["n"]
        scores=conn.execute("SELECT COUNT(*) AS n FROM tournament_scores").fetchone()["n"]
    return jsonify({"users":users,"friendships":friends,"messages":messages,"tournament_entries":scores})


@app.get("/api/friends")
def get_friends():
    uid = session.get("user_id")
    if not uid: return jsonify({"error": "Please log in."}), 401
    with db() as conn:
        rows = conn.execute("""SELECT u.username, f.status, f.user_b, f.user_a
            FROM friendships f JOIN users u ON u.id=CASE WHEN f.user_a=? THEN f.user_b ELSE f.user_a END
            WHERE f.user_a=? OR f.user_b=? ORDER BY f.created_at DESC LIMIT 100""",(uid,uid,uid)).fetchall()
    return jsonify({"friends":[{"username":r["username"],"status":r["status"],
        "incoming":r["user_b"]==uid and r["status"]=="pending"} for r in rows]})


@app.post("/api/friends")
def add_friend():
    uid=session.get("user_id")
    if not uid: return jsonify({"error":"Please log in."}),401
    username=str((request.get_json(silent=True) or {}).get("username","")).strip()
    if not re.fullmatch(r"[A-Za-z0-9_]{3,20}",username): return jsonify({"error":"Enter a valid username."}),400
    with db() as conn:
        target=conn.execute("SELECT id FROM users WHERE username=? COLLATE NOCASE",(username,)).fetchone()
        if not target or target["id"]==uid: return jsonify({"error":"Player not found, or that's you."}),404
        row=conn.execute("SELECT user_a,user_b,status FROM friendships WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)",(uid,target["id"],target["id"],uid)).fetchone()
        if row and row["status"]=="accepted": return jsonify({"ok":True,"status":"accepted"})
        if row and row["user_a"]==target["id"]:
            conn.execute("UPDATE friendships SET status='accepted' WHERE user_a=? AND user_b=?",(target["id"],uid)); status="accepted"
        elif row:
            status="pending"
        else:
            conn.execute("INSERT INTO friendships(user_a,user_b,status) VALUES(?,?,'pending')",(uid,target["id"])); status="pending"
    return jsonify({"ok":True,"status":status})


@app.post("/api/friends/accept")
def accept_friend():
    uid=session.get("user_id")
    if not uid: return jsonify({"error":"Please log in."}),401
    username=str((request.get_json(silent=True) or {}).get("username","")).strip()
    with db() as conn:
        target=conn.execute("SELECT id FROM users WHERE username=? COLLATE NOCASE",(username,)).fetchone()
        if not target: return jsonify({"error":"Player not found."}),404
        changed=conn.execute("UPDATE friendships SET status='accepted' WHERE user_a=? AND user_b=? AND status='pending'",(target["id"],uid)).rowcount
    return jsonify({"ok":True}) if changed else (jsonify({"error":"No pending request."}),404)


@app.get("/api/chat")
def get_chat():
    uid=session.get("user_id")
    if not uid: return jsonify({"error":"Please log in."}),401
    name=request.args.get("with","")[:20]
    with db() as conn:
        other=conn.execute("SELECT id FROM users WHERE username=? COLLATE NOCASE",(name,)).fetchone()
        if not other: return jsonify({"messages":[]})
        f=conn.execute("SELECT status FROM friendships WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)",(uid,other["id"],other["id"],uid)).fetchone()
        if not f or f["status"]!="accepted": return jsonify({"error":"Chat is for accepted friends only."}),403
        rows=conn.execute("""SELECT u.username AS sender,m.message,m.created_at FROM community_messages m
            JOIN users u ON u.id=m.sender_id WHERE (m.sender_id=? AND m.receiver_id=?) OR (m.sender_id=? AND m.receiver_id=?)
            ORDER BY m.id DESC LIMIT 50""",(uid,other["id"],other["id"],uid)).fetchall()
    return jsonify({"messages":[dict(r) for r in reversed(rows)]})


@app.post("/api/chat")
def send_chat():
    uid=session.get("user_id")
    if not uid: return jsonify({"error":"Please log in."}),401
    payload=request.get_json(silent=True) or {}; name=str(payload.get("with","")).strip()[:20]; msg=str(payload.get("message","")).strip()
    if not msg or len(msg)>300: return jsonify({"error":"Messages must be 1–300 characters."}),400
    with db() as conn:
        other=conn.execute("SELECT id FROM users WHERE username=? COLLATE NOCASE",(name,)).fetchone()
        if not other: return jsonify({"error":"Player not found."}),404
        f=conn.execute("SELECT status FROM friendships WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)",(uid,other["id"],other["id"],uid)).fetchone()
        if not f or f["status"]!="accepted": return jsonify({"error":"Add and accept each other first."}),403
        conn.execute("INSERT INTO community_messages(sender_id,receiver_id,message) VALUES(?,?,?)",(uid,other["id"],msg))
    return jsonify({"ok":True})


@app.post("/api/tournament-score")
def save_tournament_score():
    uid=session.get("user_id")
    if not uid: return jsonify({"error":"Please log in."}),401
    payload=request.get_json(silent=True) or {}; event=str(payload.get("event","weekly_arcade"))[:32]
    try: score=max(0,min(1000000,int(payload.get("score",0))))
    except (TypeError,ValueError): return jsonify({"error":"Invalid score."}),400
    if not re.fullmatch(r"[a-z0-9_-]{3,32}",event): return jsonify({"error":"Invalid event."}),400
    with db() as conn:
        conn.execute("""INSERT INTO tournament_scores(user_id,event_key,score) VALUES(?,?,?)
            ON CONFLICT(user_id,event_key) DO UPDATE SET score=MAX(score,excluded.score),updated_at=CURRENT_TIMESTAMP""",(uid,event,score))
        rows=conn.execute("""SELECT u.username,t.score FROM tournament_scores t JOIN users u ON u.id=t.user_id
            WHERE t.event_key=? ORDER BY t.score DESC LIMIT 20""",(event,)).fetchall()
    return jsonify({"ok":True,"leaderboard":[dict(r) for r in rows]})


@app.route("/play/<game_id>")
def play_game(game_id):
    if not re.fullmatch(r"[0-9]{1,20}", game_id):
        abort(404)
    game = next((g for g in load_games() if g["game_id"] == game_id), None)
    if game is None:
        abort(404)
    return redirect(f"https://www.roblox.com/games/{game_id}/", code=302)


@app.errorhandler(404)
def not_found(error):
    return render_template("404.html"), 404


# CART3R BOOST marketplace: service listings and order requests; no payment processing.
def init_boost_db():
    with db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS boost_listings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            game TEXT NOT NULL, service_type TEXT NOT NULL, title TEXT NOT NULL,
            description TEXT NOT NULL, price_cents INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS boost_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            listing_id INTEGER NOT NULL REFERENCES boost_listings(id) ON DELETE CASCADE,
            buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'requested',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")

init_boost_db()


@app.get("/boost")
def cart3r_boost():
    return render_template("boost.html", username=session.get("username"))


@app.get("/api/boost/listings")
def boost_listings():
    init_boost_db()
    game, service = request.args.get("game", "").strip(), request.args.get("service", "").strip()
    sql = """SELECT l.id,l.game,l.service_type,l.title,l.description,l.price_cents,
                    l.created_at,u.username AS seller
             FROM boost_listings l JOIN users u ON u.id=l.seller_id"""
    clauses, params = [], []
    if game: clauses.append("l.game=?"); params.append(game)
    if service: clauses.append("l.service_type=?"); params.append(service)
    if clauses: sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY l.created_at DESC LIMIT 100"
    with db() as conn: rows = conn.execute(sql, params).fetchall()
    return jsonify({"listings": [dict(row) for row in rows]})


@app.post("/api/boost/listings")
def create_boost_listing():
    uid = session.get("user_id")
    if not uid: return jsonify({"error": "Log in to create a listing."}), 401
    p = request.get_json(silent=True) or {}
    game, service = str(p.get("game", "")).strip(), str(p.get("service_type", "")).strip()
    title, desc = str(p.get("title", "")).strip(), str(p.get("description", "")).strip()
    try: cents = int(round(float(p.get("price", 0)) * 100))
    except (TypeError, ValueError): return jsonify({"error": "Enter a valid price."}), 400
    games = {"Fortnite", "Minecraft", "Roblox", "Call of Duty", "Rocket League"}
    services = {"Rank coaching", "Level progression", "Item farming help"}
    if game not in games or service not in services:
        return jsonify({"error": "Choose a supported game and service."}), 400
    if not 5 <= len(title) <= 70 or not 20 <= len(desc) <= 600:
        return jsonify({"error": "Title must be 5–70 characters; description 20–600."}), 400
    if not 100 <= cents <= 10000: return jsonify({"error": "Price must be $1–$100."}), 400
    blocked = ("account login", "account sharing", "cheat", "hack", "bot", "stolen")
    if any(x in (title + " " + desc).lower() for x in blocked):
        return jsonify({"error": "No account access, cheats, hacks, bots, or stolen items."}), 400
    init_boost_db()
    with db() as conn:
        cur = conn.execute("""INSERT INTO boost_listings
            (seller_id,game,service_type,title,description,price_cents)
            VALUES(?,?,?,?,?,?)""", (uid,game,service,title,desc,cents))
    return jsonify({"ok": True, "id": cur.lastrowid})


@app.post("/api/boost/orders")
def request_boost_order():
    uid = session.get("user_id")
    if not uid: return jsonify({"error": "Log in to request a service."}), 401
    p = request.get_json(silent=True) or {}
    try: lid = int(p.get("listing_id", 0))
    except (TypeError, ValueError): return jsonify({"error": "Invalid listing."}), 400
    note = str(p.get("note", "")).strip()[:300]
    init_boost_db()
    with db() as conn:
        listing = conn.execute("SELECT seller_id FROM boost_listings WHERE id=?", (lid,)).fetchone()
        if not listing: return jsonify({"error": "Listing not found."}), 404
        if listing["seller_id"] == uid: return jsonify({"error": "You cannot request your own listing."}), 400
        cur = conn.execute("INSERT INTO boost_orders(listing_id,buyer_id,note) VALUES(?,?,?)", (lid,uid,note))
    return jsonify({"ok": True, "order_id": cur.lastrowid,
                    "message": "Request sent. This is not a payment or confirmed booking."})


@app.get("/api/boost/orders")
def my_boost_orders():
    uid = session.get("user_id")
    if not uid: return jsonify({"error": "Log in to view requests."}), 401
    init_boost_db()
    with db() as conn:
        rows = conn.execute("""SELECT o.id,o.status,o.note,o.created_at,l.title,l.game,
            buyer.username AS buyer,seller.username AS seller
            FROM boost_orders o JOIN boost_listings l ON l.id=o.listing_id
            JOIN users buyer ON buyer.id=o.buyer_id JOIN users seller ON seller.id=l.seller_id
            WHERE o.buyer_id=? OR l.seller_id=? ORDER BY o.created_at DESC LIMIT 100""", (uid,uid)).fetchall()
    return jsonify({"orders": [dict(row) for row in rows]})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
