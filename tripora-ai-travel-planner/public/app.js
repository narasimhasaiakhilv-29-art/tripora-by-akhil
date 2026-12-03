const form = document.getElementById("plannerForm");
const results = document.getElementById("results");
const toast = document.getElementById("toast");
let currentPlan = null;

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}
function money(value, currency = "INR") {
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value || 0); }
  catch { return `${currency} ${Math.round(value || 0).toLocaleString("en-IN")}`; }
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function renderPlan(plan) {
  currentPlan = plan;
  document.getElementById("resultDestination").textContent = plan.destination;
  document.getElementById("resultSummary").textContent = plan.summary || "A trip designed around your interests.";
  document.getElementById("resultMeta").innerHTML = [
    `🗓️ ${plan.duration} days`, `👥 ${plan.travelers} travelers`, `💰 ${money(plan.estimatedBudget, plan.currency)}`,
    plan.aiGenerated ? "✨ AI generated" : "✦ Sample itinerary"
  ].map(item => `<span class="meta-chip">${escapeHtml(item)}</span>`).join("");

  document.getElementById("itineraryList").innerHTML = (plan.itinerary || []).map(day => `
    <article class="day-card"><div class="day-title"><span class="day-number">DAY ${day.day}</span><h4>${escapeHtml(day.title)}</h4></div>
    ${(day.activities || []).map(activity => `<div class="activity"><small>${escapeHtml(activity.time)}</small><strong>${escapeHtml(activity.name)}</strong><p>${escapeHtml(activity.detail)}</p></div>`).join("")}</article>
  `).join("");

  document.getElementById("budgetTotal").textContent = money(plan.estimatedBudget, plan.currency);
  const budget = plan.budgetBreakdown || [];
  document.getElementById("budgetBreakdown").innerHTML = budget.map(item => {
    const percent = plan.estimatedBudget ? Math.min(100, Math.round(item.amount / plan.estimatedBudget * 100)) : 0;
    return `<div class="budget-line"><span>${escapeHtml(item.category)}</span><b>${money(item.amount, plan.currency)}</b></div><div class="budget-bar"><span style="width:${percent}%"></span></div>`;
  }).join("");
  document.getElementById("tipsList").innerHTML = (plan.tips || []).map(tip => `<li>${escapeHtml(tip)}</li>`).join("");
  results.classList.remove("hidden");
  results.scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    const saved = JSON.parse(localStorage.getItem("triporaTrips") || "[]");
    saved.unshift({ destination: plan.destination, duration: plan.duration, createdAt: new Date().toISOString(), plan });
    localStorage.setItem("triporaTrips", JSON.stringify(saved.slice(0, 8)));
  } catch {}
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = form.querySelector("button[type=submit]");
  const original = button.innerHTML;
  const interests = [...form.querySelectorAll('input[type="checkbox"]:checked')].map(el => el.value);
  const payload = {
    destination: document.getElementById("destination").value.trim(),
    days: Number(document.getElementById("days").value),
    travelers: Number(document.getElementById("travelers").value),
    budget: Number(document.getElementById("budget").value),
    currency: "INR",
    interests
  };
  if (!payload.destination) return notify("Please enter a destination.");
  if (!payload.budget || payload.budget < 500) return notify("Please enter a budget of at least ₹500.");
  button.disabled = true;
  button.innerHTML = "✦ Creating your adventure...";
  try {
    const response = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not create your plan.");
    renderPlan(data);
    if (data.aiNote) notify(data.aiNote);
  } catch (error) {
    notify(error.message || "Something went wrong. Please try again.");
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
});

document.querySelectorAll(".destination-card").forEach(card => {
  card.addEventListener("click", () => {
    document.getElementById("destination").value = card.dataset.destination;
    document.getElementById("planner").scrollIntoView({ behavior: "smooth" });
    notify(`${card.dataset.destination} selected — make it your next adventure!`);
  });
});
document.getElementById("newPlan").addEventListener("click", () => {
  document.getElementById("planner").scrollIntoView({ behavior: "smooth" });
  document.getElementById("destination").focus();
});
document.getElementById("printPlan").addEventListener("click", () => window.print());
document.querySelector(".menu-toggle").addEventListener("click", () => {
  const nav = document.querySelector(".navbar nav");
  const visible = nav.style.display === "flex";
  nav.style.display = visible ? "none" : "flex";
  nav.style.position = "absolute";
  nav.style.top = "95px";
  nav.style.left = "15px";
  nav.style.right = "15px";
  nav.style.padding = "18px";
  nav.style.background = "white";
  nav.style.borderRadius = "14px";
  nav.style.boxShadow = "0 10px 30px #17213b20";
  nav.style.zIndex = "10";
  nav.style.flexDirection = "column";
});
