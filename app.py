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



@app.route("/study-ai")
def study_ai():
    return render_template("study_ai.html")


@app.post("/api/study-ai")
def study_ai_api():
    payload = request.get_json(silent=True) or {}
    question = str(payload.get("message", "")).strip()
    mode = str(payload.get("mode", "explain")).strip().lower()
    if not question:
        return jsonify({"error": "Type a question or paste your school notes first."}), 400
    if len(question) > 12000:
        return jsonify({"error": "Please keep each message under 12,000 characters."}), 413
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not api_key:
        return jsonify({"error": "Study AI is built, but the site owner needs to add an OPENAI_API_KEY in Render environment variables to activate the AI tutor."}), 503
    modes = {
        "explain": "Explain the school question clearly, step by step, using age-appropriate language. Check understanding.",
        "steps": "Break the task into small steps. Give hints and explain what to do at each step without skipping reasoning.",
        "summarize": "Summarize the supplied notes into clear headings and concise bullet points. Do not invent facts absent from the notes.",
        "quiz": "Create a short practice quiz based only on the supplied topic or notes. Ask one question at a time and wait for the learner's answer.",
        "check": "Review the learner's draft for clarity, grammar, and reasoning. Give constructive feedback and explain suggested changes; preserve their own voice."
    }
    instruction = modes.get(mode, modes["explain"])
    system_prompt = (
        "You are CART3R Study AI, a friendly and patient schoolwork tutor. "
        "Help the learner understand and complete their own work. " + instruction + " "
        "Be accurate, encouraging, concise, and never shame the learner. "
        "If the prompt lacks context, ask a clarifying question. "
        "Do not fabricate source details, citations, or assignment requirements. "
        "If asked for an answer, show the reasoning and explain the concept, not just a bare answer. "
        "Remind the learner not to share passwords, addresses, or other private information."
    )
    body = json.dumps({
        "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": question}
        ],
        "temperature": 0.4,
        "max_tokens": 900
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=body,
        headers={"Authorization": "Bearer " + api_key, "Content-Type": "application/json"},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=35) as response:
            result = json.loads(response.read().decode("utf-8"))
        answer = result["choices"][0]["message"]["content"].strip()
        return jsonify({"answer": answer})
    except urllib.error.HTTPError as exc:
        app.logger.warning("Study AI provider returned HTTP %s", exc.code)
        if exc.code == 429:
            return jsonify({"error": "Study AI is busy or the API quota is exhausted. Try again later."}), 503
        if exc.code in (401, 403):
            return jsonify({"error": "The Study AI API key is invalid or does not have access. Check the Render environment variable."}), 503
        return jsonify({"error": "The AI service couldn't complete that request. Please try again."}), 502
    except (urllib.error.URLError, TimeoutError, KeyError, IndexError, ValueError):
        app.logger.exception("Study AI request failed")
        return jsonify({"error": "Study AI couldn't connect right now. Please try again."}), 502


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


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
