"""US Eastern time without a time-zone database: UTC-4 from the second Sunday in March to the first Sunday in November, else UTC-5."""
from datetime import datetime, timedelta, timezone


def sunday(year, month, n):
    d = datetime(year, month, 1, tzinfo=timezone.utc)
    return d + timedelta(days=(6 - d.weekday()) % 7 + 7 * (n - 1))


def eastern(t):
    t = t.astimezone(timezone.utc)
    summer = sunday(t.year, 3, 2) + timedelta(hours=7) <= t < sunday(t.year, 11, 1) + timedelta(hours=6)
    return t.astimezone(timezone(timedelta(hours=-4 if summer else -5)))


if __name__ == '__main__':          # the day and time a US run records
    print(eastern(datetime.now(timezone.utc)).strftime('%Y-%m-%d %H:%M ET'))
