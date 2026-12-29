"""finance-prep · recalcul indépendant des indicateurs avec NumPy et SciPy.

Lit les séries en JSON sur l'entrée standard, rend les indicateurs en JSON.
"""
import json
import sys

import numpy as np
from scipy import optimize

d = json.load(sys.stdin)
ids = list(d["qty"])
prices = np.array([d["prices"][i] for i in ids])
flows = np.array([d["flows"].get(i, [0] * prices.shape[1]) for i in ids])
returns = (prices[:, 1:] + flows[:, 1:]) / prices[:, :-1] - 1
cash_returns = np.array(d["risk_free"][:-1]) / 252

values = np.array([d["qty"][i] for i in ids]) * prices[:, -1]
total = values.sum() + d["cash"]
w = np.append(values / total, d["cash"] / total)
full = np.vstack([returns, cash_returns])
cov = np.cov(full)
variance = w @ cov @ w
r = w @ full
bench = d["equity_share"] * np.array(d["equity"][1:]) + (1 - d["equity_share"]) * np.array(d["bonds"][1:])
q = np.quantile(r, 0.05)

b = d["bond"]
YEAR = 365.25 * 86400000
end = np.datetime64(b["maturity"], "ms").astype("datetime64[D]")
month = end.astype("datetime64[M]")
day = end - month.astype("datetime64[D]")
dates = [(month - 12 * k).astype("datetime64[D]") + day for k in range(60)]
tau = np.array([(x.astype("datetime64[ms]").astype(float) - b["now"]) / YEAR for x in dates])
keep = tau > 0
tau = tau[keep]
cf = np.full(tau.size, b["coupon"] * 100)
cf[0] += 100
zero = b["level"] + b["slope"] * np.exp(-tau / 3)


def price(s):
    return float(np.sum(cf * (1 + zero + s) ** -tau))


spread = optimize.brentq(lambda s: price(s) - b["price"], -0.05, 0.5, xtol=1e-14)
h = 1e-5
json.dump({
    "vol": float(np.sqrt(variance * 252)),
    "varRate": float(max(0, -q)),
    "es": float(-r[r <= q].mean()),
    "beta": float(np.cov(r, bench)[0, 1] / np.var(bench, ddof=1)),
    "te": float(np.std(r - bench, ddof=1) * np.sqrt(252)),
    "riskShare": {i: float(x) for i, x in zip(ids, w * (cov @ w) / variance)},
    "spread": spread,
    "duration": (price(spread - h) - price(spread + h)) / (2 * h * b["price"]),
}, sys.stdout)
