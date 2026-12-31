"""Build a standalone GitHub Pages site from the supplied historical data."""
import json
import os
from pathlib import Path

from engine import build_report, predict, read_draws
from official_stats import official_stats, power_model

# Vercel Web Analytics (cookie-free unique visitor counts); /_vercel/insights only exists on Vercel deployments.
VERCEL_ANALYTICS = (
    "<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>\n"
    '<script defer src="/_vercel/insights/script.js"></script>\n'
)


def build(analytics=None):
    root = Path(__file__).resolve().parent
    output = root / "dist"
    output.mkdir(exist_ok=True)
    if analytics is None:
        analytics = bool(os.environ.get("VERCEL"))
    for name in ("index.html", "lab.html", "app.js", "picker.js", "style.css", "lab.css", "stats.js"):
        content = (root / "web" / name).read_text(encoding="utf-8")
        content = content.replace("'/api/model'", "'model.json'")
        content = content.replace("'/api/report'", "'report.json'")
        content = content.replace("'/api/stats'", "'stats.json'")
        content = content.replace('href="/"', 'href="./"')
        if analytics and name.endswith(".html"):
            content = content.replace("</head>", VERCEL_ANALYTICS + "</head>", 1)
        (output / name).write_text(content, encoding="utf-8")
    model = power_model(root / "data")
    report = build_report(root / "data/Toto655_testdata.txt", root / "data/Toto655_target.txt")
    for name, data in (("model.json", model), ("report.json", report), ("stats.json", official_stats(root / "data"))):
        (output / name).write_text(json.dumps(data), encoding="utf-8")
    (output / ".nojekyll").touch()
    print(f"Built static site: {output}")


if __name__ == "__main__":
    build()

