import sys
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pocasie as p

CODES = {28: "lightrain", 29: "partlycloudy_day", 30: "cloudy", 31: "heavysnowshowersandthunder_day"}
HIGH = {28: 7.4, 29: 9.0, 30: 4.5, 31: 12.0}


def sample():
    """Ako MET Norway: najprv po hodinách, neskôr po 6 hodinách."""
    t, rows = datetime(2026, 12, 27, 7, tzinfo=timezone.utc), []
    while t < datetime(2027, 1, 3, tzinfo=timezone.utc):
        high, code = HIGH.get(t.day, 2.0), CODES.get(t.day, "cloudy")
        rows.append({"time": t.strftime("%Y-%m-%dT%H:%M:%SZ"), "data": {
            "instant": {"details": {"air_temperature": -5.0}},
            "next_12_hours": {"summary": {"symbol_code": code}},
            "next_6_hours": {"summary": {"symbol_code": code},
                             "details": {"air_temperature_max": high if t.hour == 12 else -4.0}}}})
        t += timedelta(hours=1 if t < datetime(2026, 12, 29, 18, tzinfo=timezone.utc) else 6)
    return {"properties": {"timeseries": rows}}


class Tests(unittest.TestCase):
    def setUp(self):
        self.days = p.build(sample(), date(2026, 12, 27))

    def test_tomorrow_first_then_three_days(self):
        self.assertEqual([d["day"].day for d in self.days], [28, 29, 30, 31])
        self.assertEqual([d["temp"] for d in self.days], [7, 9, 5, 12])
        self.assertEqual([d["icon"] for d in self.days], ["rain", "partly", "cloud", "storm"])

    def test_missing_day_or_old_data_stops(self):
        with self.assertRaises(RuntimeError):
            p.build(sample(), date(2027, 1, 5))
        old = sample()
        old["properties"]["meta"] = {"updated_at": "2020-01-01T00:00:00Z"}
        with self.assertRaises(RuntimeError):
            p.build(old, date(2026, 12, 27))

    def test_ordinals(self):
        self.assertEqual([p.ordinal(n) for n in (1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31)],
                         "1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 23rd 31st".split())

    def test_page(self):
        page = p.render(self.days)
        self.assertIn("Monday, <b>December 28th, 2026</b>", page)
        self.assertEqual(page.count('class="page"'), p.COPIES)
        self.assertNotIn("{{", page)

    def test_pdf_and_mail(self):
        pdf = p.make_pdf(self.days)
        env = {"MAIL_USER": "a@example.com", "MAIL_PASSWORD": "ab cd", "MAIL_TO": "b@example.com, c@example.com"}
        with patch.dict("os.environ", env), patch("smtplib.SMTP_SSL") as ssl:
            p.send(self.days, pdf)
        smtp = ssl.return_value.__enter__.return_value
        smtp.login.assert_called_once_with("a@example.com", "abcd")
        mail = smtp.send_message.call_args[0][0]
        self.assertEqual(mail["To"], "b@example.com, c@example.com")
        self.assertEqual(next(mail.iter_attachments()).get_filename(), "pocasie-2026-12-28.pdf")
        self.assertIn("Monday 28.12.: 7 °C, Rain", mail.get_body().get_content())


if __name__ == "__main__":
    unittest.main()
