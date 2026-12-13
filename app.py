# Backend: Flask serves the web page and does the calculations in Python.
# Run:  pip install flask   then   python app.py   and open http://127.0.0.1:5000
from flask import Flask, jsonify, request

app = Flask(__name__, static_folder="static", static_url_path="")


def compound_interest(start, years, rate, n):
    """Value after each year: A = P * (1 + r/n) ** (n * t). Returns a list of (year, invested, value)."""
    rows = []
    for year in range(1, years + 1):
        rows.append((year, start, start * (1 + rate / 100 / n) ** (n * year)))
    return rows


def sip(start, monthly, years, rate, step_up):
    """Same month-by-month logic as calculator_lists.py. The SIP grows by step_up % each year."""
    i = rate / 100 / 12
    balance = invested = start
    rows = []
    for year in range(1, years + 1):
        for month in range(12):
            balance = (balance + monthly) * (1 + i)
            invested += monthly
        monthly *= 1 + step_up / 100
        rows.append((year, invested, balance))
    return rows


def number(data, key, low, high):
    """Read one number from the request and check that it is in range."""
    try:
        value = float(data[key])
    except (KeyError, TypeError, ValueError):
        raise ValueError(f"Please enter a number for '{key}'.")
    if not low <= value <= high:
        raise ValueError(f"'{key}' must be between {low:g} and {high:g}.")
    return value


@app.route("/")
def home():
    return app.send_static_file("index.html")


@app.route("/api/calculate", methods=["POST"])
def calculate():
    data = request.get_json(silent=True) or {}
    try:
        start = number(data, "start", 0, 1e10)
        years = int(number(data, "years", 1, 60))
        rate = number(data, "rate", 0, 50)
        if data.get("mode") == "sip":
            monthly = number(data, "monthly", 0, 1e9)
            step_up = number(data, "step_up", 0, 50)
            rows = sip(start, monthly, years, rate, step_up)
        else:
            n = int(number(data, "freq", 1, 365))
            rows = compound_interest(start, years, rate, n)
    except ValueError as error:
        return jsonify(error=str(error)), 400
    _, invested, value = rows[-1]
    return jsonify(
        rows=[{"year": y, "invested": inv, "value": val} for y, inv, val in rows],
        invested=invested, gains=value - invested, value=value)


if __name__ == "__main__":
    app.run(debug=True)
