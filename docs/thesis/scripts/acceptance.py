"""Cross-check the pre-defence snapshot and compute section 6 Г from its inputs."""
from collections import Counter
from decimal import Decimal, ROUND_HALF_UP


def reconcile(f):
    reqs, cases = f["requirements"], f["testcases"]
    assert [r["id"] for r in reqs] == [f"R-{i:02}" for i in range(1, 17)]
    assert [t["id"] for t in cases] == [f"T-{i:02}" for i in range(1, 33)]
    partial = [r["id"] for r in reqs if r["status"] == "partially met"]
    unverified = [r["id"] for r in reqs if r["status"] == "not verified"]
    pending = [t["id"] for t in cases if t["status"] == "not run"]
    assert partial == ["R-01", "R-12"] and unverified == ["R-15"]
    assert pending == ["T-03", "T-30", "T-32"]
    for r in reqs:
        assert r["tests"].split(", ") == [t["id"] for t in cases if t["req"] == r["id"]]
    assert cases[30]["req"] == "R-16" and cases[30]["status"] == "pass"
    assert reqs[15]["status"] == "met"
    counts = Counter(r["status"] for r in reqs)
    outcomes = Counter(t["status"] for t in cases)
    assert counts == f["req"]["counts"] == {"met": 13, "partially met": 2, "not verified": 1}
    assert outcomes == f["tests"]["by_status"] == {"pass": 29, "not run": 3}
    assert (f["req"]["total"], f["req"]["met"], f["req"]["partial"], f["req"]["not_verified"]) == (len(reqs), counts["met"], len(partial), len(unverified))
    assert (f["tests"]["total"], f["tests"]["passed"]) == (len(cases), outcomes["pass"])
    rd = f["readiness"]
    assert [s["weight"] for s in rd["sections"]] == [5, 15, 20, 10, 20, 20, 5, 5]
    exact = Decimal(0)
    for s in rd["sections"]:
        assert 0 <= s["ready"] <= 100
        contribution = Decimal(str(s["ready"])) * s["weight"] / 100
        s["contrib"] = f"{contribution:.2f}"
        exact += contribution
    rd["total_exact"] = f"{exact:.2f}"
    rd["total"] = str(exact.quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    rd["verdict"] = "above the 70 % threshold" if exact > 70 else "at or below the 70 % threshold"
    req = f["req"]
    brief = (f"Of {len(reqs)} requirements, {counts['met']} were met, {len(partial)} partially met "
             f"(R-01 and R-12) and {len(unverified)} not verified (R-15).")
    tests = (f"{outcomes['pass']} of {len(cases)} acceptance tests passed. "
             f"We did not run {len(pending)} tests (T-03, T-30 and T-32).")
    req["brief"] = brief
    req["summary_text"] = (brief + " R-01 still requires external email delivery and sign-in on an installed iOS PWA. "
                           "For R-12, the interface passed the automated language checks, but a native Kazakh speaker has yet to review it. "
                           "R-15 requires push receipts from physical Android and iOS devices.")
    req["conclusion_text"] = (f"The prototype met {req['met']} of {len(reqs)} requirements in the laboratory. "
                              "The 2 partially met requirements concern email sign-in (R-01) and native review of the Kazakh text (R-12). "
                              "Physical push delivery (R-15) remains unverified.")
    f["tests"]["brief"] = tests
    f["tests"]["summary_text"] = (tests + " T-03 requires an external mailbox and an installed iOS PWA. "
                                  "T-30 requires physical devices. T-32 requires a native Kazakh reviewer.")
    return f
