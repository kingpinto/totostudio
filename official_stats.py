"""Verified source snapshots, separate from the supplied experimental benchmark."""
import csv
import json
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlparse

GAMES = {55: "power_655", 58: "supreme_658"}


def read_official(directory, maximum, include_draws=False):
    stem = "official_" + GAMES[maximum]
    path = Path(directory) / (stem + ".csv")
    metadata = Path(directory) / (stem + "_provenance.json")
    if not path.exists() or not metadata.exists():
        return {"available": False, "message": "No official snapshot is available for this game."}
    provenance = json.loads(metadata.read_text(encoding="utf-8"))
    for key in ("source_name", "source_url", "retrieved_at"):
        if not isinstance(provenance.get(key), str) or not provenance[key]:
            raise ValueError(f"{stem}: missing {key}")
    url = urlparse(provenance["source_url"])
    if url.scheme != "https" or url.hostname not in ("sportstoto.com.my", "www.sportstoto.com.my", "rst.sportstoto.com.my"):
        raise ValueError(f"{stem}: invalid official source")
    retrieved = datetime.fromisoformat(provenance["retrieved_at"].replace("Z", "+00:00"))
    if retrieved.tzinfo is None:
        raise ValueError(f"{stem}: retrieval time needs a timezone")
    draws = {}
    required = ["date"] + [f"n{i}" for i in range(1, 7)]
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if reader.fieldnames != required:
            raise ValueError(f"{stem}: invalid schema")
        for row in reader:
            if None in row:
                raise ValueError(f"{stem}: extra columns")
            day = date.fromisoformat(row["date"])
            numbers = sorted(int(row[f"n{i}"]) for i in range(1, 7))
            if day.isoformat() != row["date"] or day > retrieved.date() or day in draws or len(set(numbers)) != 6 or not all(1 <= n <= maximum for n in numbers):
                raise ValueError(f"{stem}: invalid or duplicate draw: {day}")
            draws[day] = numbers
    if not draws:
        raise ValueError(f"{stem}: empty snapshot")
    days = sorted(draws)
    counts = Counter(n for numbers in draws.values() for n in numbers)
    summary = {"available": True, "count": len(days), "first": days[0].isoformat(),
            "latest": days[-1].isoformat(), "latest_numbers": draws[days[-1]],
            "frequencies": [{"number": n, "count": counts[n]} for n in range(1, maximum+1)],
            "provenance": {k: provenance[k] for k in ("source_name", "source_url", "retrieved_at", "coverage_note") if k in provenance}}
    if include_draws:
        summary["draws"] = [(day, draws[day]) for day in days]
    return summary


def official_stats(directory):
    output = {}
    for maximum in GAMES:
        try:
            output[str(maximum)] = read_official(directory, maximum)
        except (ValueError, OSError, TypeError, KeyError) as error:
            output[str(maximum)] = {"available": False, "message": "Official snapshot failed validation; statistics are unavailable."}
    return output

def power_model(directory):
    """A descriptive historical picker preset; never selects the benchmark method."""
    from engine import Draw, predict, read_draws
    try:
        data = read_official(directory, 55, include_draws=True)
        if data["available"]:
            history = [Draw(day.isoformat(), day, tuple(numbers)) for day, numbers in data["draws"]]
            return {"ticket": predict(history, "ensemble"), "after": data["latest"], "draws": data["count"],
                    "source": "official", "source_name": data["provenance"]["source_name"],
                    "source_url": data["provenance"]["source_url"]}
    except (ValueError, OSError, TypeError, KeyError):
        pass
    history = read_draws(Path(directory) / "Toto655_testdata.txt")
    return {"ticket": predict(history, "ensemble"), "after": history[-1].date.isoformat(),
            "draws": len(history), "source": "supplied"}
