"use client";

import { useState, useEffect } from "react";

type Step = { text: string; seconds: number };

const COLORS = {
  bg: "#EEF1EC",
  card: "#FFFFFF",
  accent: "#5B8A72",
  accentHover: "#4A7360",
  text: "#2C3A33",
  muted: "#7A8A80",
  track: "#E3E8E1",
};

const EXAMPLES = ["להכין מצגת למשקיעים", "לסדר את החדר", "לענות למייל שנתקעתי עליו"];

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function Home() {
  const [screen, setScreen] = useState<"input" | "loading" | "steps">("input");
  const [task, setTask] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [breaking, setBreaking] = useState(false);

  const current = steps[index];

  useEffect(() => {
    if (screen === "steps" && steps[index]) {
      setSecondsLeft(steps[index].seconds);
    }
  }, [index, steps, screen]);

  useEffect(() => {
    if (screen !== "steps" || done || secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft, done, screen]);

  async function handleBreakdown() {
    const t = task.trim();
    if (!t) return;
    setError(null);
    setScreen("loading");
    try {
      const res = await fetch("/api/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: t }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "משהו השתבש.");
      setSteps(data.steps);
      setIndex(0);
      setDone(false);
      setNote(null);
      setScreen("steps");
    } catch (e) {
      setError(e instanceof Error ? e.message : "משהו השתבש. נסה שוב.");
      setScreen("input");
    }
  }

  async function handleBreakDownMore() {
    if (breaking || !current) return;
    setBreaking(true);
    setNote(null);
    try {
      const res = await fetch("/api/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, step: current.text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "משהו השתבש.");
      // מחליפים את הצעד הנוכחי במיקרו-צעדים שלו
      setSteps((prev) => [...prev.slice(0, index), ...data.steps, ...prev.slice(index + 1)]);
      setNote("פירקתי את זה לצעדים קטנים יותר. רק הצעד הראשון 🙂");
    } catch {
      setNote("לא הצלחתי לפרק כרגע. נסה שוב עוד רגע.");
    } finally {
      setBreaking(false);
    }
  }

  function handleDone() {
    setNote(null);
    if (index + 1 >= steps.length) setDone(true);
    else setIndex(index + 1);
  }

  function handleHard() {
    setNote("לא נורא. אפשר גם ללחוץ על \"פרק עוד\" ואני אקטין את הצעד.");
  }

  function handleNewTask() {
    setScreen("input");
    setTask("");
    setSteps([]);
    setIndex(0);
    setDone(false);
    setError(null);
    setNote(null);
  }

  const total = current?.seconds ?? 1;
  const progress = current ? secondsLeft / total : 0;
  const circumference = 2 * Math.PI * 90;
  const dashoffset = circumference * (1 - progress);

  return (
    <main
      dir="rtl"
      style={{ backgroundColor: COLORS.bg, color: COLORS.text }}
      className="min-h-screen flex flex-col items-center justify-center px-6 py-10"
    >
      <div className="w-full max-w-md flex flex-col items-center">
        <div className="text-sm font-medium mb-8" style={{ color: COLORS.muted }}>
          צעד
        </div>

        {screen === "input" && (
          <div
            className="w-full rounded-3xl px-6 py-10 flex flex-col gap-6 fade-in"
            style={{ backgroundColor: COLORS.card, boxShadow: "0 8px 30px rgba(44,58,51,0.06)" }}
          >
            <h1 className="text-2xl font-semibold text-center">על מה נעבוד?</h1>
            <textarea
              value={task}
              onChange={(e) => setTask(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleBreakdown();
              }}
              placeholder="כתוב משימה אחת... אפילו משהו קטן"
              rows={3}
              dir="rtl"
              className="w-full rounded-2xl p-4 text-lg resize-none outline-none"
              style={{ backgroundColor: COLORS.bg, color: COLORS.text }}
            />
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setTask(ex)}
                  className="text-sm px-3 py-1.5 rounded-full transition-colors"
                  style={{ backgroundColor: COLORS.bg, color: COLORS.muted }}
                >
                  {ex}
                </button>
              ))}
            </div>
            {error && (
              <p className="text-sm text-center" style={{ color: "#B4544A" }}>
                {error}
              </p>
            )}
            <button
              onClick={handleBreakdown}
              disabled={!task.trim()}
              className="w-full py-4 rounded-2xl text-white text-lg font-medium transition-opacity disabled:opacity-40"
              style={{ backgroundColor: COLORS.accent }}
            >
              פרק את זה לצעדים קטנים
            </button>
          </div>
        )}

        {screen === "loading" && (
          <div
            className="w-full rounded-3xl px-6 py-16 flex flex-col items-center gap-6 fade-in"
            style={{ backgroundColor: COLORS.card, boxShadow: "0 8px 30px rgba(44,58,51,0.06)" }}
          >
            <div className="spinner" />
            <p style={{ color: COLORS.muted }}>מפרק לצעדים קטנים...</p>
          </div>
        )}

        {screen === "steps" && done && (
          <div
            className="w-full rounded-3xl px-6 py-12 flex flex-col items-center text-center gap-6 fade-in"
            style={{ backgroundColor: COLORS.card, boxShadow: "0 8px 30px rgba(44,58,51,0.06)" }}
          >
            <div className="text-5xl">🌱</div>
            <h1 className="text-2xl font-semibold">כל הכבוד. סיימת את כל הצעדים.</h1>
            <p style={{ color: COLORS.muted }}>עצם ההתחלה הייתה הישג.</p>
            <button
              onClick={handleNewTask}
              className="mt-2 px-6 py-3 rounded-2xl font-medium text-white"
              style={{ backgroundColor: COLORS.accent }}
            >
              משימה חדשה
            </button>
          </div>
        )}

        {screen === "steps" && !done && current && (
          <div
            key={`${index}-${steps.length}`}
            className="w-full rounded-3xl px-6 py-10 flex flex-col items-center text-center gap-8 fade-in"
            style={{ backgroundColor: COLORS.card, boxShadow: "0 8px 30px rgba(44,58,51,0.06)" }}
          >
            <p className="text-2xl font-semibold leading-relaxed">{current.text}</p>

            <div className="relative w-52 h-52">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="90" fill="none" stroke={COLORS.track} strokeWidth="8" />
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  stroke={COLORS.accent}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashoffset}
                  style={{ transition: "stroke-dashoffset 1s linear" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {secondsLeft > 0 ? (
                  <span className="text-4xl font-semibold tabular-nums">{formatTime(secondsLeft)}</span>
                ) : (
                  <span className="text-lg font-medium px-6" style={{ color: COLORS.muted }}>
                    קח את הזמן שאתה צריך 🙂
                  </span>
                )}
              </div>
            </div>

            {note && (
              <p className="text-sm px-4 leading-relaxed" style={{ color: COLORS.muted }}>
                {note}
              </p>
            )}

            <div className="w-full flex flex-col gap-3">
              <button
                onClick={handleDone}
                className="w-full py-4 rounded-2xl text-white text-lg font-medium transition-colors"
                style={{ backgroundColor: COLORS.accent }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = COLORS.accentHover)}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = COLORS.accent)}
              >
                סיימתי ✓
              </button>
              <div className="flex gap-3">
                <button
                  onClick={handleHard}
                  className="flex-1 py-3 rounded-2xl font-medium"
                  style={{ backgroundColor: COLORS.bg, color: COLORS.text }}
                >
                  קשה לי
                </button>
                <button
                  onClick={handleBreakDownMore}
                  disabled={breaking}
                  className="flex-1 py-3 rounded-2xl font-medium disabled:opacity-50"
                  style={{ backgroundColor: COLORS.bg, color: COLORS.text }}
                >
                  {breaking ? "מפרק..." : "פרק עוד"}
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "steps" && !done && (
          <div className="flex gap-2 mt-8 flex-wrap justify-center max-w-xs">
            {steps.map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all"
                style={{
                  width: i === index ? 10 : 8,
                  height: i === index ? 10 : 8,
                  backgroundColor: i <= index ? COLORS.accent : COLORS.track,
                  opacity: i === index ? 1 : i < index ? 0.5 : 1,
                }}
              />
            ))}
          </div>
        )}
      </div>

      <style>{`
        .fade-in { animation: fadeIn 0.4s ease; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .spinner { width: 44px; height: 44px; border-radius: 50%; border: 4px solid #E3E8E1; border-top-color: #5B8A72; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .fade-in { animation: none; } .spinner { animation-duration: 1.5s; } }
      `}</style>
    </main>
  );
}
