"""Référence indépendante : put de Black-Scholes, variance minimale et Sharpe maximal avec SciPy (SLSQP)."""
import json
import sys

import numpy as np
from scipy.optimize import minimize
from scipy.stats import norm

d = json.load(sys.stdin)
S, mu = np.array(d["S"]), np.array(d["mu"])
eq = np.array(d["equity"], dtype=float)
n = len(mu)
cons = [
    {"type": "eq", "fun": lambda w: w.sum() - d["total"]},
    {"type": "ineq", "fun": lambda w: w @ eq - d["min"]},
    {"type": "ineq", "fun": lambda w: d["max"] - w @ eq},
]
bounds = [(0, c) for c in d["cap"]]


def solve(f):
    best = None
    rng = np.random.default_rng(0)
    for _ in range(12):
        x0 = rng.dirichlet(np.ones(n)) * d["total"]
        r = minimize(f, x0, bounds=bounds, constraints=cons, method="SLSQP", options={"maxiter": 800, "ftol": 1e-13})
        if r.success and (best is None or r.fun < best):
            best = r.fun
    return best


min_var = solve(lambda w: 100 * (w @ S @ w)) / 100
sharpe = -solve(lambda w: -(w @ mu) / np.sqrt(w @ S @ w))
s, k, tau, r, sig = 292, 277, 0.5, 0.021, 0.163
d1 = (np.log(s / k) + (r + sig**2 / 2) * tau) / (sig * np.sqrt(tau))
put = k * np.exp(-r * tau) * norm.cdf(sig * np.sqrt(tau) - d1) - s * norm.cdf(-d1)
print(json.dumps({"minVol": float(np.sqrt(min_var)), "maxSharpe": float(sharpe), "put": float(put)}))
