import json
import re
from pathlib import Path
from flask import Flask, abort, redirect, render_template

BASE_DIR = Path(__file__).resolve().parent
app = Flask(__name__)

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
