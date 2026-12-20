export const SHORT =
  "Explain in two sentences what a hash table is.";

export const LONG =
  "Write a detailed technical explanation of how TCP congestion control works, covering slow start, congestion avoidance, fast retransmit and the differences between Reno and cubic. Aim for about 700 words of continuous prose.";

export const latencyShort = {
  id: "latency-short",
  suite: "a",
  attempts: 3,
  maxTokens: 2000,
  messages: () => [{ role: "user", content: SHORT }],
  grade: (rec) => {
    const words = rec.content.trim().split(/\s+/).filter(Boolean).length;
    return { pass: rec.status === 200 && words >= 20, detail: `finish=${rec.finish ?? "none"} words=${words} (floor 20)` };
  },
};

export const latencyLong = {
  id: "latency-long",
  suite: "a",
  attempts: 3,
  maxTokens: 4000,
  messages: () => [{ role: "user", content: LONG }],
  grade: (rec) => {
    const words = rec.content.trim().split(/\s+/).filter(Boolean).length;
    return { pass: rec.status === 200 && words >= 300, detail: `finish=${rec.finish ?? "none"} words=${words} (target 700)` };
  },
};
