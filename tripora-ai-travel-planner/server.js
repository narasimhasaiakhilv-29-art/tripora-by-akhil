require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const destinations = {
  "goa": { description: "Sun-kissed beaches, Portuguese heritage and relaxed coastal vibes.", highlights: ["Baga Beach", "Fort Aguada", "Fontainhas", "Dudhsagar Falls"] },
  "jaipur": { description: "Royal palaces, colourful bazaars and rich Rajasthani culture.", highlights: ["Amber Fort", "Hawa Mahal", "City Palace", "Jantar Mantar"] },
  "manali": { description: "Mountain views, pine forests and adventurous Himalayan escapes.", highlights: ["Solang Valley", "Hadimba Temple", "Old Manali", "Atal Tunnel"] },
  "kerala": { description: "Peaceful backwaters, tea gardens and lush tropical landscapes.", highlights: ["Alleppey Backwaters", "Munnar", "Fort Kochi", "Eravikulam National Park"] },
  "hyderabad": { description: "Historic landmarks, lively markets and famous local cuisine.", highlights: ["Charminar", "Golconda Fort", "Hussain Sagar", "Salar Jung Museum"] },
  "agra": { description: "A historic city known for Mughal architecture and the Taj Mahal.", highlights: ["Taj Mahal", "Agra Fort", "Mehtab Bagh", "Fatehpur Sikri"] },
  "mumbai": { description: "A vibrant city of coastal views, food, art and iconic landmarks.", highlights: ["Gateway of India", "Marine Drive", "Elephanta Caves", "Colaba Causeway"] },
  "delhi": { description: "A fascinating mix of historic monuments, markets and modern culture.", highlights: ["India Gate", "Qutub Minar", "Humayun's Tomb", "Chandni Chowk"] }
};

function fallbackPlan(input) {
  const place = input.destination.trim();
  const key = place.toLowerCase();
  const info = destinations[key] || {
    description: `Explore the culture, food, scenery and popular attractions of ${place}.`,
    highlights: [`Explore ${place} city centre`, `Visit a popular landmark in ${place}`, `Discover local food`, `Enjoy a nearby scenic spot`]
  };
  const days = Math.min(10, Math.max(1, Number(input.days) || 3));
  const interests = (input.interests || ["Sightseeing", "Food"]).join(", ");
  const budget = Number(input.budget) || 10000;
  const perDay = Math.round(budget / days);
  const schedule = [];
  for (let i = 0; i < days; i++) {
    const a = info.highlights[(i * 2) % info.highlights.length];
    const b = info.highlights[(i * 2 + 1) % info.highlights.length];
    schedule.push({
      day: i + 1,
      title: ["Arrival & first impressions", "Discover the highlights", "Local experiences", "Explore beyond the city", "A relaxed day out"][i % 5],
      activities: [
        { time: "Morning", name: a, detail: `Start your day exploring ${a}. Take time for photos and enjoy the surroundings.` },
        { time: "Afternoon", name: b, detail: `Continue to ${b}. Explore nearby places and try a local lunch.` },
        { time: "Evening", name: "Local food & free time", detail: `Enjoy local food, shopping or a relaxed evening. Interests: ${interests}.` }
      ]
    });
  }
  return {
    destination: place,
    summary: info.description,
    duration: days,
    estimatedBudget: budget,
    currency: input.currency || "INR",
    travelers: Number(input.travelers) || 1,
    tips: ["Check opening hours and entry fees before visiting.", "Keep some flexibility in your schedule for unexpected discoveries.", "Carry valid identification and stay hydrated.", "Confirm transport and accommodation before departure."],
    budgetBreakdown: [
      { category: "Accommodation", amount: Math.round(budget * 0.35) },
      { category: "Food", amount: Math.round(budget * 0.2) },
      { category: "Transport", amount: Math.round(budget * 0.25) },
      { category: "Activities", amount: Math.round(budget * 0.15) },
      { category: "Other", amount: Math.round(budget * 0.05) }
    ],
    itinerary: schedule,
    aiGenerated: false
  };
}

app.post("/api/plan", async (req, res) => {
  const input = req.body || {};
  if (!input.destination || !String(input.destination).trim()) {
    return res.status(400).json({ error: "Please enter a destination." });
  }
  const days = Number(input.days);
  if (!Number.isFinite(days) || days < 1 || days > 10) {
    return res.status(400).json({ error: "Trip duration must be between 1 and 10 days." });
  }

  const fallback = fallbackPlan(input);
  if (!process.env.GEMINI_API_KEY) return res.json(fallback);

  try {
    const prompt = `You are a helpful travel-planning assistant. Create a realistic ${days}-day travel plan for ${input.destination}.
Travelers: ${input.travelers || 1}. Total budget: ${input.currency || "INR"} ${input.budget || 10000}.
Interests: ${(input.interests || []).join(", ") || "sightseeing"}.
Return ONLY valid JSON with this exact shape:
{"destination":"...","summary":"...","duration":${days},"estimatedBudget":number,"currency":"...","travelers":number,"tips":["..."],"budgetBreakdown":[{"category":"Accommodation","amount":number},{"category":"Food","amount":number},{"category":"Transport","amount":number},{"category":"Activities","amount":number},{"category":"Other","amount":number}],"itinerary":[{"day":1,"title":"...","activities":[{"time":"Morning","name":"...","detail":"..."},{"time":"Afternoon","name":"...","detail":"..."},{"time":"Evening","name":"...","detail":"..."}]}]}
Keep suggestions practical. Do not claim live availability or exact current prices.`;
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(process.env.GEMINI_API_KEY),
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.7 } }) }
    );
    if (!response.ok) throw new Error("AI service request failed");
    const data = await response.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) throw new Error("Empty AI response");
    const plan = JSON.parse(raw);
    plan.aiGenerated = true;
    res.json(plan);
  } catch (error) {
    console.error("Gemini error:", error.message);
    res.json({ ...fallback, aiNote: "AI service was unavailable, so a sample itinerary is shown." });
  }
});

app.get("/api/destinations", (_req, res) => {
  res.json(Object.entries(destinations).map(([name, data]) => ({ name: name[0].toUpperCase() + name.slice(1), ...data })));
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`Tripora is running at http://localhost:${PORT}`));