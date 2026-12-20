"""Descriptive statistics for the measurements.

Deliberately identical to scripts/summarize.py in the repository (docs/evidence/SUMMARY.md),
so that the thesis and the evidence summary report the same numbers:
- median = mean of the middle pair; p95 = nearest rank (29th of 30);
- 95 % CI of the median = percentile bootstrap, 10 000 resamples, seed 130,
  resampling blocks of 5 consecutive trials for the network batches;
- proportions: 95 % Wilson score interval.
"""
import math
import random
import statistics as st

BOOT = 10000
SEED = 130


def pct(v, q):
    return sorted(v)[math.ceil(q * len(v)) - 1]


def median_ci(v, cluster):
    rng = random.Random(SEED)
    blocks = [v[i:i + cluster] for i in range(0, len(v), cluster)]
    meds = [st.median(sum(rng.choices(blocks, k=len(blocks)), [])) for _ in range(BOOT)]
    return pct(meds, .025), pct(meds, .975)


def describe(values, cluster=1):
    v = list(values)
    lo, hi = median_ci(v, cluster)
    return {'n': len(v), 'median': st.median(v), 'p95': pct(v, .95), 'min': min(v), 'max': max(v),
            'mean': st.mean(v), 'sd': st.stdev(v) if len(v) > 1 else 0.0, 'median_ci': [lo, hi]}


def wilson(k, n, z=1.959963984540054):
    p = k / n
    den = 1 + z * z / n
    c = (p + z * z / (2 * n)) / den
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return [max(0.0, c - h), min(1.0, c + h)]


def zero_failure_n(p=0.95, conf=0.95):
    """Smallest number of consecutive successes for which the exact one-sided
    lower bound of the success rate reaches p (p**n <= 1 - conf)."""
    return math.ceil(math.log(1 - conf) / math.log(p))
