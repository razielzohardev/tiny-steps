type Step = { text: string; seconds: number };

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

function buildPrompt(task: string, step?: string) {
  if (step) {
    return `המשימה הכללית היא: "${task}".
הצעד הבא בתוכה תקוע מדי: "${step}".
פרק את הצעד הזה למיקרו-צעדים קטנים וקלים במיוחד לביצוע, בעברית, כל אחד עם משך זמן מוערך בשניות (בין 30 ל-300).
החזר אך ורק JSON תקין במבנה: [{ "text": "...", "seconds": 60 }, ...] בלי טקסט נוסף.`;
  }
  return `פרק את המשימה הבאה לצעדים קטנים, ברורים וקלים לביצוע, בעברית: "${task}".
לכל צעד תן משך זמן מוערך בשניות (בין 30 ל-300).
החזר אך ורק JSON תקין במבנה: [{ "text": "...", "seconds": 60 }, ...] בלי טקסט נוסף.`;
}

function parseSteps(raw: string): Step[] {
  const cleaned = raw.trim().replace(/^```(json)?/, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) throw new Error("invalid shape");
  return parsed.map((s) => ({
    text: String(s.text),
    seconds: Number(s.seconds) || 60,
  }));
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "GEMINI_API_KEY לא מוגדר." }, { status: 500 });
  }

  const body = await request.json();
  const task = typeof body.task === "string" ? body.task.trim() : "";
  const step = typeof body.step === "string" ? body.step.trim() : undefined;

  if (!task) {
    return Response.json({ error: "חסרה משימה." }, { status: 400 });
  }

  try {
    const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(task, step) }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });

    if (!res.ok) {
      return Response.json({ error: "השירות לא זמין כרגע." }, { status: 502 });
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return Response.json({ error: "לא התקבלה תשובה תקינה." }, { status: 502 });
    }

    const steps = parseSteps(text);
    return Response.json({ steps });
  } catch {
    return Response.json({ error: "משהו השתבש. נסה שוב." }, { status: 500 });
  }
}
