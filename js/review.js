// Review schedule ported from DeepTutor (HKUDS, Apache-2.0): deeptutor/services/practice/scheduler.py and
// review_strategy.py. Changed: rewritten in JavaScript, two plans only, and dates held before the exam day.
(function (root) {
  const DAY = 864e5, MIN = 6e4;
  const PLANS = {
    steady: { wrongDelay: 1440, againDelay: 10, firstGood: 3, ease: 2.5, hardMul: 1.2, maxInterval: 365 },
    cram: { wrongDelay: 10, againDelay: 10, firstGood: 1.5, ease: 1.4, hardMul: 1.2, maxInterval: 7 }
  };
  const examMs = d => d ? new Date(d + "T00:00").getTime() : 0;
  function next(st, rating, now, S, examDate) {
    st = st || {}; let interval = st.i ?? 1, ease = st.e ?? S.ease, n = st.n || 0;
    if (rating === "again") { interval = S.againDelay / 1440; ease = Math.max(1.3, ease - 0.2); }
    else if (rating === "hard") { interval = Math.max(1, interval * S.hardMul); ease = Math.max(1.3, ease - 0.15); }
    else interval = interval <= 1 || !n ? S.firstGood : interval * ease;
    interval = Math.min(S.maxInterval, interval); const ex = examMs(examDate);
    if (ex > now) interval = Math.min(interval, Math.max(1 / 24, (ex - now) / DAY - 1));
    return { ...st, i: Math.round(interval * 1000) / 1000, e: Math.round(ease * 100) / 100, n: n + 1, due: Math.round(now + interval * DAY) };
  }
  // First time a question is answered, outside review.
  function first(st, right, now, S) {
    if (!right) return { ...(st || {}), miss: (st && st.miss || 0) + 1, i: 1, n: 0, due: now + S.wrongDelay * MIN };
    return st && st.due ? st : { i: 1, n: 0, due: now + S.firstGood * DAY };
  }
  root.REVIEW = { PLANS, next, first, DAY }; if (typeof module !== "undefined") module.exports = root.REVIEW;
})(typeof window !== "undefined" ? window : globalThis);
