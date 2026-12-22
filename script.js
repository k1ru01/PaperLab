const papers = [
  { exam: "A/L", year: "2024", medium: "Tamil", subject: "Combined Mathematics", note: "Paper I & II + marking guide", paper: "#", marking: "#" },
  { exam: "A/L", year: "2024", medium: "Tamil", subject: "Engineering Technology (ETECH)", note: "Full exam set for revision", paper: "#", marking: "#" },
  { exam: "A/L", year: "2024", medium: "English", subject: "ICT", note: "MCQ & structured essays", paper: "#", marking: "#" },
  { exam: "O/L", year: "2023", medium: "Tamil", subject: "Mathematics", note: "Parts A & B bundle", paper: "#", marking: "#" }
];

const flashcards = [
  { topic: "Combined Maths", front: "Derivative of sin(kx)?", back: "k·cos(kx)" },
  { topic: "ICT", front: "Time complexity of binary search?", back: "O(log n)" },
  { topic: "ETECH", front: "Ohm's Law formula?", back: "V = I × R" }
];

const cheatsheets = [
  { tag: "Maths", title: "Trigonometry Core", code: "sin²θ + cos²θ = 1\n1 + tan²θ = sec²θ" },
  { tag: "Physics / SFT", title: "Kinematics", code: "v = u + at\ns = ut + ½at²\nv² = u² + 2as" },
  { tag: "ICT", title: "Logic Gates", code: "AND: A·B\nOR: A + B\nNAND: (A·B)'" }
];

// Tabs
const tabs = document.querySelectorAll(".tab");
const panels = {
  papers: document.getElementById("panel-papers"),
  timer: document.getElementById("panel-timer"),
  flashcards: document.getElementById("panel-flashcards"),
  cheatsheets: document.getElementById("panel-cheatsheets")
};
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    Object.values(panels).forEach((p) => p.classList.remove("active"));
    panels[tab.dataset.tab].classList.add("active");
  });
});

// 1. Papers filter
let examFilter = "all";
const papersGrid = document.getElementById("papersGrid");
const mediumFilter = document.getElementById("mediumFilter");
const paperSearch = document.getElementById("paperSearch");

function renderPapers() {
  const med = mediumFilter.value;
  const q = paperSearch.value.trim().toLowerCase();
  const list = papers.filter((p) =>
    (examFilter === "all" || p.exam === examFilter) &&
    (med === "all" || p.medium === med) &&
    (!q || `${p.subject} ${p.year} ${p.exam}`.toLowerCase().includes(q))
  );
  papersGrid.innerHTML = list.map((p) => `
    <article class="item-card">
      <div class="meta-row"><span>${p.exam} • ${p.year}</span><span>${p.medium}</span></div>
      <h3>${p.subject}</h3>
      <p>${p.note}</p>
      <div class="btn-row">
        <a class="btn primary" href="${p.paper}" target="_blank" rel="noopener">Paper</a>
        <a class="btn success" href="${p.marking}" target="_blank" rel="noopener">Marking</a>
      </div>
    </article>
  `).join("") || `<div class="item-card"><p>No papers match that filter.</p></div>`;
}

document.querySelectorAll("#examPills .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll("#examPills .chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    examFilter = chip.dataset.exam;
    renderPapers();
  });
});
mediumFilter.addEventListener("change", renderPapers);
paperSearch.addEventListener("input", renderPapers);

// 2. Timer + Scores
let remaining = 120 * 60;
let intervalId = null;
const timerDisplay = document.getElementById("timerDisplay");
const timerToggle = document.getElementById("timerToggle");

function drawTimer() {
  const m = String(Math.floor(remaining / 60)).padStart(2, "0");
  const s = String(remaining % 60).padStart(2, "0");
  timerDisplay.textContent = `${m}:${s}`;
}

document.querySelectorAll(".preset-row .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    clearInterval(intervalId); intervalId = null; timerToggle.textContent = "Start";
    document.querySelectorAll(".preset-row .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    remaining = Number(btn.dataset.mins) * 60;
    drawTimer();
  });
});

timerToggle.addEventListener("click", () => {
  if (intervalId) {
    clearInterval(intervalId); intervalId = null; timerToggle.textContent = "Resume";
  } else {
    timerToggle.textContent = "Pause";
    intervalId = setInterval(() => {
      if (remaining > 0) { remaining -= 1; drawTimer(); }
      else { clearInterval(intervalId); intervalId = null; timerToggle.textContent = "Start"; }
    }, 1000);
  }
});
document.getElementById("timerReset").addEventListener("click", () => {
  clearInterval(intervalId); intervalId = null; timerToggle.textContent = "Start";
  const activeMins = Number(document.querySelector(".preset-row .chip.active")?.dataset.mins || 120);
  remaining = activeMins * 60;
  drawTimer();
});

const STORAGE_SCORES = "paperlab_scores_v1";
const scoreForm = document.getElementById("scoreForm");
const scoreHistory = document.getElementById("scoreHistory");

function loadScores() {
  const items = JSON.parse(localStorage.getItem(STORAGE_SCORES) || "[]");
  scoreHistory.innerHTML = items.slice(0, 6).map((x) =>
    `<li><span>${x.subject}</span><strong>${x.got}/${x.total} (${x.pct}%)</strong></li>`
  ).join("") || `<li><span>No attempts logged yet</span><strong>--</strong></li>`;
  document.getElementById("kpiScores").textContent = items.length;
  const avg = items.length ? Math.round(items.reduce((a, b) => a + b.pct, 0) / items.length) : null;
  document.getElementById("kpiAvg").textContent = avg !== null ? `${avg}%` : "--%";
}

scoreForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const subject = document.getElementById("scoreSubject").value.trim();
  const got = Number(document.getElementById("scoreGot").value);
  const total = Number(document.getElementById("scoreTotal").value);
  if (!subject || total <= 0) return;
  const items = JSON.parse(localStorage.getItem(STORAGE_SCORES) || "[]");
  items.unshift({ subject, got, total, pct: Math.round((got / total) * 100) });
  localStorage.setItem(STORAGE_SCORES, JSON.stringify(items));
  scoreForm.reset();
  document.getElementById("scoreTotal").value = 100;
  loadScores();
});

// 3. Flashcards
const STORAGE_MASTERED = "paperlab_mastered_v1";
let cardIdx = 0;
let showBack = false;
const flashcard = document.getElementById("flashcard");

function renderCard() {
  const c = flashcards[cardIdx];
  const mastered = JSON.parse(localStorage.getItem(STORAGE_MASTERED) || "[]");
  document.getElementById("cardCounter").textContent = `Card ${cardIdx + 1} / ${flashcards.length}`;
  document.getElementById("cardTopic").textContent = c.topic;
  document.getElementById("sideTag")?.remove();
  document.getElementById("cardSide").textContent = showBack ? "BACK (ANSWER)" : "FRONT (QUESTION)";
  document.getElementById("cardText").textContent = showBack ? c.back : c.front;
  document.getElementById("kpiCards").textContent = mastered.length;
}

flashcard.addEventListener("click", () => { showBack = !showBack; renderCard(); });
document.getElementById("nextCard").addEventListener("click", () => { cardIdx = (cardIdx + 1) % flashcards.length; showBack = false; renderCard(); });
document.getElementById("prevCard").addEventListener("click", () => { cardIdx = (cardIdx - 1 + flashcards.length) % flashcards.length; showBack = false; renderCard(); });
document.getElementById("markMastered").addEventListener("click", () => {
  const mastered = new Set(JSON.parse(localStorage.getItem(STORAGE_MASTERED) || "[]"));
  mastered.add(cardIdx);
  localStorage.setItem(STORAGE_MASTERED, JSON.stringify([...mastered]));
  renderCard();
});

// 4. Cheatsheets
document.getElementById("cheatsGrid").innerHTML = cheatsheets.map((s) => `
  <article class="item-card">
    <div class="meta-row"><span>${s.tag}</span><span>Quick Ref</span></div>
    <h3>${s.title}</h3>
    <pre class="sheet-code">${s.code}</pre>
  </article>
`).join("");

renderPapers();
drawTimer();
loadScores();
renderCard();
