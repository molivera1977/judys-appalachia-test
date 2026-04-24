/*************************************************
  JUDY'S APPALACHIA — ONLINE TEST
  Mr. O Standard | Upgraded Template v2.0
  Features: Timer, Progress Bar, Written Responses,
            Auto-Save, Missed Q Review, Color-Coded
            Results, Confetti on Pass (70%+)
*************************************************/

// ── CONFIG ──────────────────────────────────────
const GOOGLE_FORM_ACTION = "https://docs.google.com/forms/d/e/1FAIpQLSeL9A8JTdn_DkAVF_3ivwc5X3ExIuo72bjvbrB9JJntAjRF2g/formResponse";
const ENTRY_IDS = {
  NAME:    "entry.2114871058",
  VOCAB:   "entry.1025442899",
  COMP:    "entry.478290490",
  CLOZE:   "entry.315330554",
  WRITTEN: "entry.439544498",
  TIME:    "entry.25982965"
};

const STUDENT_CODES = ["judy101", "judy102", "judy103"];
const TEACHER_CODE  = "9377";
const SAVE_KEY      = "judys_appalachia_test_v1";
const WRITTEN_KEY   = "judys_appalachia_written_v1";
const TIMER_KEY     = "judys_appalachia_timer_v1";

// ── HELPERS ─────────────────────────────────────
const app = document.getElementById("app");
const $ = sel => document.querySelector(sel);

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getLetterGrade(pct) {
  if (pct >= 97) return "A+";
  if (pct >= 93) return "A";
  if (pct >= 90) return "A-";
  if (pct >= 87) return "B+";
  if (pct >= 83) return "B";
  if (pct >= 80) return "B-";
  if (pct >= 77) return "C+";
  if (pct >= 73) return "C";
  if (pct >= 70) return "C-";
  if (pct >= 67) return "D+";
  if (pct >= 63) return "D";
  if (pct >= 60) return "D-";
  return "F";
}

function wrapWordsInElement(element, idPrefix) {
  let wordIndex = 0;
  function wrapNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const words = node.nodeValue.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      words.forEach(part => {
        if (/\s+/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else if (part.length > 0) {
          const span = document.createElement('span');
          span.id = `${idPrefix}-${wordIndex++}`;
          span.textContent = part;
          frag.appendChild(span);
        }
      });
      node.parentNode.replaceChild(frag, node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      Array.from(node.childNodes).forEach(child => wrapNode(child));
    }
  }
  Array.from(element.childNodes).forEach(child => wrapNode(child));
}

// ── TIMER ───────────────────────────────────────
let timerInterval = null;
let elapsedSeconds = 0;

function startTimer() {
  clearInterval(timerInterval);
  const saved = localStorage.getItem(TIMER_KEY);
  elapsedSeconds = saved ? parseInt(saved) : elapsedSeconds;
  timerInterval = setInterval(() => {
    elapsedSeconds++;
    localStorage.setItem(TIMER_KEY, elapsedSeconds);
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
}

function updateTimerDisplay() {
  const el = document.getElementById("timerDisplay");
  if (!el) return;
  const m = Math.floor(elapsedSeconds / 60).toString().padStart(2, '0');
  const s = (elapsedSeconds % 60).toString().padStart(2, '0');
  el.textContent = `${m}:${s}`;
}

// ── READ ALOUD ───────────────────────────────────
function getBestVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find(v => v.lang === "en-US" && v.name.includes("Google"))
      || voices.find(v => v.name.includes("Microsoft") && v.name.includes("United States"))
      || voices.find(v => v.lang === "en-US")
      || voices.find(v => v.lang.startsWith("en"));
}

if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = getBestVoice;
}

function setInteractionLocks(locked) {
  document.querySelectorAll(".choice, #submitBtn, #nextBtn").forEach(el => {
    if (el) el.disabled = locked;
  });
}

function readAloudWithHighlight() {
  window.speechSynthesis.cancel();
  document.querySelectorAll('.highlight-word').forEach(el => el.classList.remove('highlight-word'));

  const qEl = document.getElementById("questionText");
  if (!qEl) return;

  const parts = [];
  const qText = qEl.innerText.replace(/_+/g, "blank").replace(/—/g, ", ");
  parts.push({ text: qText, prefix: 'prompt' });

  document.querySelectorAll(".choice").forEach((btn, i) => {
    const span = btn.querySelector(".choice-text");
    const raw = (span ? span.innerText : btn.innerText).replace(/_+/g, "blank");
    parts.push({ text: `Choice ${String.fromCharCode(65+i)}. ${raw}`, prefix: `choice-${i}` });
  });

  let partIdx = 0;
  const voice = getBestVoice();
  setInteractionLocks(true);

  function speakNext() {
    if (partIdx >= parts.length) {
      document.querySelectorAll('.highlight-word').forEach(el => el.classList.remove('highlight-word'));
      setInteractionLocks(false);
      return;
    }
    const part = parts[partIdx];
    const utt = new SpeechSynthesisUtterance(part.text);
    if (voice) utt.voice = voice;
    utt.lang = "en-US"; utt.rate = 0.9;
    utt.onboundary = (e) => {
      if (e.name === 'word') {
        const before = part.text.substring(0, e.charIndex).trim().split(/\s+/);
        let wi = (before[0] === '' ? 0 : before.length - 1) + 1;
        if (part.prefix.startsWith('choice')) wi -= 2;
        document.querySelectorAll('.highlight-word').forEach(el => el.classList.remove('highlight-word'));
        const target = document.getElementById(`${part.prefix}-${wi}`);
        if (target) target.classList.add('highlight-word');
      }
    };
    utt.onend = () => { partIdx++; speakNext(); };
    utt.onerror = () => setInteractionLocks(false);
    window.speechSynthesis.speak(utt);
  }
  speakNext();
}

// ── STATE ────────────────────────────────────────
let studentName = "";
let sections = [];
let sectionIndex = 0;
let selected = new Set();
let writtenAnswers = {};

function saveProgress() {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ studentName, sections, sectionIndex }));
}

function saveWritten() {
  localStorage.setItem(WRITTEN_KEY, JSON.stringify(writtenAnswers));
}

// ── START SCREEN ─────────────────────────────────
function renderStart() {
  const hasSaved = !!localStorage.getItem(SAVE_KEY);
  app.innerHTML = `
    <div class="card">
      <h2>Enter Your Name to Begin</h2>
      <input type="text" id="studentName" placeholder="Your full name" autocomplete="off">
      <div class="btn-row">
        <button class="btn-start" id="startBtn">Start New Test</button>
        ${hasSaved ? `<button class="btn-secondary" id="resumeBtn">Resume Previous Test</button>` : ""}
      </div>
    </div>`;

  $("#startBtn").onclick = () => {
    studentName = $("#studentName").value.trim();
    if (!studentName) { alert("Please enter your name."); return; }
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(WRITTEN_KEY);
    localStorage.removeItem(TIMER_KEY);
    writtenAnswers = {};
    elapsedSeconds = 0;
    renderCodeScreen();
  };

  if (hasSaved) {
    $("#resumeBtn").onclick = () => {
      const state = JSON.parse(localStorage.getItem(SAVE_KEY));
      studentName = state.studentName;
      sections = state.sections;
      sectionIndex = state.sectionIndex;
      writtenAnswers = JSON.parse(localStorage.getItem(WRITTEN_KEY) || "{}");
      startTimer();
      renderQuestion();
    };
  }
}

// ── CODE SCREEN ──────────────────────────────────
function renderCodeScreen() {
  app.innerHTML = `
    <div class="card">
      <h2>Enter Your Test Code</h2>
      <p class="center text-muted">Ask your teacher for your test code to begin.</p>
      <input type="text" id="codeInput" placeholder="e.g. judy101" autocomplete="off">
      <div class="btn-row">
        <button class="btn-start" id="codeBtn">Submit Code</button>
      </div>
      <p id="codeError" class="center" style="color:var(--wrong);display:none;margin-top:10px;font-weight:bold;">Incorrect code. Please try again.</p>
    </div>`;

  $("#codeBtn").onclick = () => {
    const code = $("#codeInput").value.trim().toLowerCase();
    if (STUDENT_CODES.includes(code)) {
      buildSections();
      startTimer();
      updateTabHighlight(0);
      renderQuestion();
    } else if (code === TEACHER_CODE) {
      renderTeacherView();
    } else {
      $("#codeError").style.display = "block";
    }
  };
}

// ── BUILD SECTIONS ────────────────────────────────
function buildSections() {
  function prepBank(rawBank, isVocab) {
    let items = isVocab
      ? rawBank.map(w => Math.random() < 0.5 ? w.def : w.usage)
      : [...rawBank];
    return items.map(q => {
      let choices = q.choices.map((text, i) => ({ text, orig: i }));
      shuffle(choices);
      let ans = Array.isArray(q.answer)
        ? q.answer.map(a => choices.findIndex(c => c.orig === a))
        : choices.findIndex(c => c.orig === q.answer);
      return { q: q.q, choices: choices.map(c => c.text), answer: ans, yourAnswer: null };
    });
    shuffle(items);
    return items;
  }

  const vocabData  = prepBank(window.VOCAB_BANK, true);  shuffle(vocabData);
  const compData   = prepBank(window.COMP_BANK,  false); shuffle(compData);
  const clozeData  = prepBank(window.CLOZE_BANK, false); shuffle(clozeData);

  sections = [
    { title: "Vocabulary",     key: "vocab",  data: vocabData,  i: 0, correct: 0, missed: [] },
    { title: "Comprehension",  key: "comp",   data: compData,   i: 0, correct: 0, missed: [] },
    { title: "Written Response", key: "written", data: window.WRITTEN_QUESTIONS, i: 0 },
    { title: "Cloze",          key: "cloze",  data: clozeData,  i: 0, correct: 0, missed: [] },
  ];
  sectionIndex = 0;
  saveProgress();
}

// ── TAB HIGHLIGHT ─────────────────────────────────
function updateTabHighlight(idx) {
  const tabs = document.querySelectorAll(".tab");
  // Map section index to tab index (written is between comp and cloze, tabs are vocab/comp/cloze)
  const tabMap = { 0: 0, 1: 1, 2: 1, 3: 2 };
  tabs.forEach((t, i) => t.classList.toggle("active", i === tabMap[idx]));
}

// ── RENDER QUESTION ───────────────────────────────
function renderQuestion() {
  window.speechSynthesis.cancel();
  updateTabHighlight(sectionIndex);

  const sec = sections[sectionIndex];

  // Written Response Section
  if (sec.key === "written") {
    renderWrittenSection();
    return;
  }

  if (sec.i >= sec.data.length) {
    sectionIndex++;
    if (sectionIndex >= sections.length) { renderResults(); return; }
    saveProgress();
    renderQuestion();
    return;
  }

  const q = sec.data[sec.i];
  const multi = Array.isArray(q.answer);
  selected = new Set();

  app.innerHTML = `
    <div class="card">
      <div class="progress-wrap">
        <div class="progress-label">
          <span>${sec.title} — Question ${sec.i + 1} of ${sec.data.length}</span>
          <span>${Math.round((sec.i / sec.data.length) * 100)}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" id="progFill" style="width:${(sec.i/sec.data.length)*100}%"></div></div>
      </div>

      ${multi ? `<p class="multi-note">★ This question has TWO correct answers. Select both.</p>` : ""}

      <div class="prompt-row">
        <div id="questionText">${q.q}</div>
        <button class="read-btn" id="readBtn">🔊 Read</button>
      </div>

      <div id="choices"></div>

      <div class="btn-row">
        <button class="btn-primary" id="submitBtn" disabled>Submit Answer</button>
        <button class="btn-secondary hidden" id="nextBtn">Next →</button>
      </div>
    </div>`;

  // Wrap words for highlight
  const qEl = document.getElementById("questionText");
  wrapWordsInElement(qEl, 'prompt');

  $("#readBtn").onclick = () => {
    if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); setInteractionLocks(false); }
    else readAloudWithHighlight();
  };

  // Render choices
  let choiceIdxs = q.choices.map((_,i) => i);
  shuffle(choiceIdxs);

  choiceIdxs.forEach((origIdx, visIdx) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    const div = document.createElement("div");
    div.innerHTML = q.choices[origIdx];
    wrapWordsInElement(div, `choice-${visIdx}`);
    btn.innerHTML = `<span class="choice-label"><strong>${["A","B","C","D","E"][visIdx]}.</strong></span> <span class="choice-text">${div.innerHTML}</span>`;
    btn.dataset.orig = origIdx;

    btn.onclick = () => {
      if (btn.disabled) return;
      if (multi) {
        btn.classList.toggle("selected");
        selected.has(origIdx) ? selected.delete(origIdx) : selected.add(origIdx);
      } else {
        selected.clear();
        document.querySelectorAll(".choice").forEach(b => b.classList.remove("selected"));
        selected.add(origIdx);
        btn.classList.add("selected");
      }
      $("#submitBtn").disabled = selected.size === 0;
    };
    $("#choices").appendChild(btn);
  });

  $("#submitBtn").onclick = () => submitAnswer(q);
  $("#nextBtn").onclick   = () => nextQuestion();
}

// ── SUBMIT ANSWER ─────────────────────────────────
function submitAnswer(q) {
  const correct = new Set(Array.isArray(q.answer) ? q.answer : [q.answer]);
  const isCorrect = selected.size === correct.size && [...selected].every(i => correct.has(i));

  document.querySelectorAll(".choice").forEach(btn => {
    const orig = parseInt(btn.dataset.orig);
    if (correct.has(orig))    btn.classList.add("correct");
    if (selected.has(orig) && !correct.has(orig)) btn.classList.add("wrong");
    btn.disabled = true;
  });

  const sec = sections[sectionIndex];
  if (isCorrect) {
    sec.correct++;
  } else {
    // Record missed question
    const correctTexts = [...correct].map(i => q.choices[i]);
    sec.missed.push({ q: q.q, correct: correctTexts });
  }

  saveProgress();
  $("#submitBtn").classList.add("hidden");
  const nb = $("#nextBtn");
  nb.classList.remove("hidden");
  nb.focus();
}

// ── NEXT QUESTION ─────────────────────────────────
function nextQuestion() {
  window.speechSynthesis.cancel();
  const sec = sections[sectionIndex];
  sec.i++;
  if (sec.i >= sec.data.length) {
    sectionIndex++;
    if (sectionIndex >= sections.length) {
      renderResults();
      return;
    }
  }
  saveProgress();
  renderQuestion();
}

// ── WRITTEN RESPONSE SECTION ──────────────────────
function renderWrittenSection() {
  const questions = window.WRITTEN_QUESTIONS;

  let html = `
    <div class="card">
      <h2>📝 Written Response</h2>
      <p class="center text-muted" style="margin-bottom:24px;">Answer each question in your own words. Your work is automatically saved as you type.</p>
      <div class="written-section">`;

  questions.forEach((wq, idx) => {
    const saved = writtenAnswers[wq.id] || "";
    // Wrap each word in the question text in a span for highlighting
    const cleanQ = wq.q.replace(/<[^>]+>/g, '');
    const wrappedQ = cleanQ.split(' ').map((word, i) =>
      `<span id="wq_${idx}-${i}">${word}</span>`
    ).join(' ');
    html += `
      <div class="written-q">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <p style="margin:0 0 12px 0;flex:1;"><strong>Question ${idx + 1}:</strong> <span id="wqText_${idx}">${wrappedQ}</span></p>
          <button class="read-btn written-read-btn" id="readWritten_${idx}" style="flex-shrink:0;">🔊 Read</button>
        </div>
        <textarea id="${wq.id}" placeholder="${wq.placeholder}">${saved}</textarea>
        <div class="autosave-note" id="note_${wq.id}">${saved ? '✓ Saved' : 'Start typing — your answer will save automatically.'}</div>
      </div>`;
  });

  html += `</div>
      <div class="btn-row">
        <button class="btn-primary" id="writtenContinueBtn">Continue to Cloze Section →</button>
      </div>
    </div>`;

  app.innerHTML = html;

  // Auto-save on each keystroke
  questions.forEach(wq => {
    const ta = document.getElementById(wq.id);
    const note = document.getElementById(`note_${wq.id}`);
    ta.addEventListener("input", () => {
      writtenAnswers[wq.id] = ta.value;
      saveWritten();
      note.textContent = "✓ Saved";
      note.classList.add("saved");
    });
  });

  // Read Aloud with karaoke highlighting for each written question
  questions.forEach((wq, idx) => {
    const btn = document.getElementById(`readWritten_${idx}`);
    if (!btn) return;
    btn.onclick = () => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        document.querySelectorAll('.highlight-word').forEach(el => el.classList.remove('highlight-word'));
        return;
      }
      const voice = getBestVoice();
      const cleanText = `Question ${idx + 1}. ${wq.q.replace(/<[^>]+>/g, '')}`;
      // Offset: "Question X. " = 3 words to skip before question words start
      const prefixWordCount = 3;
      const utt = new SpeechSynthesisUtterance(cleanText);
      if (voice) utt.voice = voice;
      utt.lang = "en-US";
      utt.rate = 0.9;

      utt.onboundary = (e) => {
        if (e.name === 'word') {
          const before = cleanText.substring(0, e.charIndex).trim().split(/\s+/);
          let wi = (before[0] === '' ? 0 : before.length - 1) + 1;
          wi -= prefixWordCount;
          document.querySelectorAll('.highlight-word').forEach(el => el.classList.remove('highlight-word'));
          if (wi >= 0) {
            const target = document.getElementById(`wq_${idx}-${wi}`);
            if (target) target.classList.add('highlight-word');
          }
        }
      };

      utt.onend = () => {
        document.querySelectorAll('.highlight-word').forEach(el => el.classList.remove('highlight-word'));
      };

      window.speechSynthesis.speak(utt);
    };
  });

  $("#writtenContinueBtn").onclick = () => {
    // Check all answered
    const unanswered = questions.filter(wq => !writtenAnswers[wq.id] || writtenAnswers[wq.id].trim().length < 5);
    if (unanswered.length > 0) {
      if (!confirm("Some written responses appear to be incomplete. Continue anyway?")) return;
    }
    sectionIndex++;
    saveProgress();
    renderQuestion();
  };
}

// ── RESULTS ───────────────────────────────────────
function renderResults() {
  stopTimer();
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(TIMER_KEY);

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  const timeStr = `${mins}m ${secs}s`;

  // Scored sections only (not written)
  const scored = sections.filter(s => s.key !== "written");
  let overallCorrect = 0, overallTotal = 0;
  scored.forEach(s => { overallCorrect += s.correct; overallTotal += s.data.length; });
  const overallPct = Math.round((overallCorrect / overallTotal) * 100);

  let resultsHTML = `
    <div class="card">
      <h2 style="color:var(--primary);">✅ Test Complete!</h2>
      <p class="center"><strong>Student:</strong> ${studentName}</p>
      <p class="center text-muted">Time: ${timeStr}</p>
      <hr style="border:0;border-top:1px solid #eee;margin:16px 0;">`;

  scored.forEach(sec => {
    const pct = Math.round((sec.correct / sec.data.length) * 100);
    const letter = getLetterGrade(pct);
    const passing = pct >= 70;
    resultsHTML += `
      <div class="result-section-card ${passing ? 'passing' : 'failing'}">
        <div class="result-section-title">${sec.title}</div>
        <div class="result-row">
          <div class="result-score">${sec.correct} / ${sec.data.length}<br><span class="text-muted">correct</span></div>
          <div class="result-pct">${pct}%</div>
          <div class="result-grade">${letter}</div>
        </div>
      </div>`;
  });

  // Written Response note
  resultsHTML += `
    <div class="result-section-card" style="background:#e8f0fe;border-color:var(--primary);">
      <div class="result-section-title">Written Response</div>
      <p style="margin:0;font-size:0.9rem;color:#444;">Your written responses have been submitted to Mr. O for review.</p>
    </div>`;

  // Missed questions review
  const allMissed = scored.flatMap(s => (s.missed || []).map(m => ({ ...m, section: s.title })));
  if (allMissed.length > 0) {
    resultsHTML += `
      <div class="missed-section">
        <h3>📚 Questions to Review (${allMissed.length} missed)</h3>`;
    allMissed.forEach(m => {
      resultsHTML += `
        <div class="missed-item">
          <div>${m.section}: ${m.q}</div>
          <div class="correct-answer">✓ Correct answer: ${m.correct.join(" AND ")}</div>
        </div>`;
    });
    resultsHTML += `</div>`;
  }

  resultsHTML += `
    <p class="center text-muted" style="margin-top:20px;font-style:italic;">Your scores and written responses have been submitted to Mr. O.</p>
    </div>`;

  app.innerHTML = resultsHTML;

  // Submit to Google Sheet
  submitToGoogle(scored, timeStr);

  // Confetti only if passing
  if (overallPct >= 70) launchConfetti();
}

// ── GOOGLE FORM SUBMISSION ────────────────────────
function submitToGoogle(scored, timeStr) {
  if (!GOOGLE_FORM_ACTION || GOOGLE_FORM_ACTION.includes("YOUR_")) return;

  const getScore = s => {
    const pct = Math.round((s.correct / s.data.length) * 100);
    return `${s.correct}/${s.data.length} (${pct}%) ${getLetterGrade(pct)}`;
  };

  const writtenText = (window.WRITTEN_QUESTIONS || [])
    .map((wq, i) => `Q${i+1}: ${writtenAnswers[wq.id] || "(no answer)"}`)
    .join("\n\n");

  const formData = new URLSearchParams();
  formData.append(ENTRY_IDS.NAME,    studentName);
  formData.append(ENTRY_IDS.VOCAB,   getScore(scored[0]));
  formData.append(ENTRY_IDS.COMP,    getScore(scored[1]));
  formData.append(ENTRY_IDS.CLOZE,   getScore(scored[2]));
  formData.append(ENTRY_IDS.WRITTEN, writtenText);
  formData.append(ENTRY_IDS.TIME,    timeStr);

  fetch(GOOGLE_FORM_ACTION, { method: "POST", mode: "no-cors", body: formData })
    .then(() => console.log("Scores submitted to Mr. O."))
    .catch(err => console.error("Submission error:", err));
}

// ── TEACHER VIEW ──────────────────────────────────
function renderTeacherView() {
  app.innerHTML = `
    <div class="card center">
      <h2>👩‍🏫 Teacher Dashboard</h2>
      <p>Logged in as Mr. O</p>
      <div class="btn-row" style="justify-content:center; margin-top:20px;">
        <button class="btn-secondary" onclick="renderStart()">← Back to Test</button>
      </div>
    </div>`;
}

// ── CONFETTI ──────────────────────────────────────
const canvas = document.getElementById("confetti-canvas");
const ctx = canvas.getContext("2d");
let particles = [], animId = null;

function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener("resize", resize); resize();

function launchConfetti() {
  particles = [];
  const colors = ["#0056a4","#b71c1c","#fbc02d","#2e7d32","#ffffff"];
  for (let i = 0; i < 180; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      c: colors[Math.floor(Math.random() * colors.length)],
      s: Math.random() * 5 + 3,
      d: Math.random() * 4 + 2,
      r: Math.random() * 360
    });
  }
  animateConfetti();
  setTimeout(() => { cancelAnimationFrame(animId); ctx.clearRect(0,0,canvas.width,canvas.height); }, 5000);
}

function animateConfetti() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  particles.forEach(p => {
    ctx.save();
    ctx.fillStyle = p.c;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r * Math.PI / 180);
    ctx.fillRect(-p.s/2, -p.s/2, p.s, p.s);
    ctx.restore();
    p.y += p.d; p.r += 2;
    if (p.y > canvas.height) p.y = -10;
  });
  animId = requestAnimationFrame(animateConfetti);
}

// ── INIT ──────────────────────────────────────────
renderStart();
