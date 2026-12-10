import json
import os
import re
import secrets
import sqlite3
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
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; "
        "base-uri 'self'; frame-ancestors 'none'"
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


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
