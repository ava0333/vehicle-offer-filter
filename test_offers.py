import unittest
from datetime import date

from offers import cutoff, screen


class Screening(unittest.TestCase):
    def check(self, text, expected, posted="2026-11-01"):
        row = dict(text=text, published=posted)
        end = date(2027, 1, 1)
        self.assertEqual(screen(row, cutoff(end, 2), end, 160, 100000)[0], expected)

    def test_calendar(self):
        self.assertEqual(cutoff(date(2024, 4, 30), 2), date(2024, 2, 29))

    def test_dates(self):
        for day in ("2026-10-31", "2027-01-02"):
            self.check("150 hp 100000 CNY", "skip", day)
        self.check("", "review", "unknown")

    def test_boundaries(self):
        self.check("160 л.с. 100 000 юаней", "match")
        self.check("160 hp 100,001 CNY", "skip")
        self.check("161 hp 90000 RMB", "skip")

    def test_chinese(self):
        self.check("动力155马力 9.99万元", "match")
        self.check("155马力 10.01万元", "skip")

    def test_ambiguous(self):
        for text in ("150 hp", "150 hp 160 hp 90000 CNY", "100–180 hp 90000 CNY",
                     "150 hp 0元", "150 hp 99000 CNY 5000 CNY"):
            self.check(text, "review")
