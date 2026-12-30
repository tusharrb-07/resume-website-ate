# My Resume Website
Made with Python and Flask.

## Run on your computer
    pip install -r requirements.txt
    python app.py
Open http://127.0.0.1:5000

- `/` is the 3D solar system, `/place/btech/` is one planet, `/resume/` is the simple resume.
- Planet pages come from `places` in `resume.json` (add funny moments in `funny`).
- Put memory photos in `static/memories/10th`, `12th` or `btech`.
- 3D is drawn with Three.js (see `static/vendor/LICENSE`).

## Change details
Edit `resume.json`, save, and refresh the browser.
To add a photo, save it as `static/photo.jpg`.

## Publish
    python freeze.py
This creates the `docs` folder. Upload the project to GitHub, then go to
Settings > Pages > Deploy from a branch > main > /docs > Save.
Run `python freeze.py` again after every change, then upload.
