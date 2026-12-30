import json
import mimetypes
from pathlib import Path

from flask import Flask, abort, render_template

mimetypes.add_type("text/javascript", ".js")  # some Windows PCs need this

app = Flask(__name__)
BASE = Path(__file__).parent
DATA_FILE = BASE / "resume.json"


def load_resume():
    # Read the file every time, so a browser refresh shows your latest changes.
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def has_photo():
    return (BASE / "static" / "photo.jpg").exists()


def memory_photos(slug):
    # Any picture you drop into static/memories/<planet>/ appears on that page.
    folder = BASE / "static" / "memories" / slug
    types = {".jpg", ".jpeg", ".png", ".webp"}
    if not folder.is_dir():
        return []
    return sorted(f.name for f in folder.iterdir() if f.suffix.lower() in types)


@app.route("/")
def universe():
    return render_template("universe.html", r=load_resume(), has_photo=has_photo())


@app.route("/place/<slug>/")
def place(slug):
    r = load_resume()
    p = next((p for p in r["places"] if p["slug"] == slug), None)
    if p is None:
        abort(404)
    page = "player.html" if slug == "player" else "place.html"
    return render_template(page, r=r, p=p, photos=memory_photos(slug))


@app.route("/resume/")
def resume():
    return render_template("index.html", r=load_resume(), has_photo=has_photo())


if __name__ == "__main__":
    app.run(debug=True)
