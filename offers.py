"""Offline screening of vehicle offers. All limits are inclusive."""
import argparse
import calendar
import csv
import json
import re
from datetime import date
from decimal import Decimal
from pathlib import Path

NUMBER = r"(?:[0-9]{1,3}(?:[ ,\u00a0\u202f][0-9]{3})+|[0-9]+)(?:\.[0-9]+)?"
POWER = r"(?:hp|л\.?\s*с\.?|马力)"
PRICE = r"(?:万元|元|CNY|RMB|юан(?:ь|я|ей))"


def values(text, unit):
    # Reject partial matches within ranges, signed values or decimal commas.
    pattern = rf"(?<![\d.,+–/-])({NUMBER})\s*({unit})(?![a-zа-я])"
    for match in re.finditer(pattern, text, re.I):
        if re.search(r"[0-9]\s*[-–/+]\s*$|[0-9][ ,\u00a0\u202f]+$", text[:match.start()]):
            continue
        amount = Decimal(re.sub(r"[,\s]", "", match[1]))
        yield amount * (10000 if match[2] == "万元" else 1)


def cutoff(day, months):
    year, month = divmod(day.year * 12 + day.month - 1 - months, 12)
    return date(year, month + 1, min(day.day, calendar.monthrange(year, month + 1)[1]))


def screen(row, start, end, hp, cny):
    try:
        posted = date.fromisoformat(row.get("published") or "")
    except ValueError:
        return "review", "invalid date"
    if not start <= posted <= end:
        return "skip", "outside date window"
    text = row.get("text") or ""
    if re.search(r"\d\s*[-–—~/至]\s*\d", text):
        return "review", "possible range"
    for name, unit, limit in (("power", POWER, hp), ("price", PRICE, cny)):
        found = set(values(text, unit))
        if len(found) != 1 or min(found) <= 0:
            return "review", f"missing or ambiguous {name}"
        if min(found) > limit:
            return "skip", f"{name} above limit"
    return "match", "within limits"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_file", type=Path)
    parser.add_argument("--as-of", type=date.fromisoformat, default=date.today())
    parser.add_argument("--months", type=int, default=2)
    parser.add_argument("--hp", type=int, required=True)
    parser.add_argument("--cny", type=int, required=True)
    args = parser.parse_args()
    if min(args.hp, args.cny) <= 0 or args.months < 0:
        parser.error("Use positive limits and nonnegative months")
    try:
        start = cutoff(args.as_of, args.months)
        with args.csv_file.open(encoding="utf-8-sig", newline="") as source:
            rows = csv.DictReader(source, delimiter=";", strict=True)
            if rows.fieldnames != ["id", "published", "text"]:
                parser.error("Expected id;published;text")
            for row in rows:
                if None in row or not row["id"]:
                    parser.error(f"Check columns and ID near line {rows.line_num}")
                status, reason = screen(row, start, args.as_of, args.hp, args.cny)
                print(json.dumps(dict(id=row["id"], status=status, reason=reason)))
    except (OSError, ValueError, csv.Error, OverflowError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
