import { courseChapters, seedQuestions } from "./questions.js";
import {
  aiActMap,
  applicationDates,
  examChecklist,
  gdprMap,
  mockExams,
  rapidDistinctions,
} from "./data/courseGuide.js";
import { textbookCases } from "./data/textbookContent.js";
import {
  addQuestionIds,
  createEmptyProgress,
  fingerprintQuestion,
  getDueQuestions,
  getNewQuestions,
  parseImport,
  recordAnswer,
  shuffle,
  STORAGE_KEY,
  validateQuestion,
} from "./study.js";

const app = document.querySelector("#app");
const today = new Date();
const dateLabel = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(today);
let progress = createEmptyProgress();
let activePage = "home";
let session = null;
let examSize = "10";
let studyChapter = "";
let libraryChapter = "";
let toastMessage = "";
let toastTimer;
let storageWarning = "";

try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (parsed.version === 1) {
      progress = { ...createEmptyProgress(), ...parsed };
    } else {storageWarning =
        "Saved progress uses a newer format. This session is running without loading it.";}
  }
} catch {
  storageWarning =
    "Saved progress could not be read. Browser storage may be unavailable or damaged.";
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    storageWarning = "";
  } catch {
    storageWarning =
      "Your changes could not be saved in this browser. Export your questions as a backup.";
  }
}

function allQuestions() {
  return [...seedQuestions, ...progress.customQuestions];
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
}

function icon(name, size = 18) {
  const paths = {
    grid:
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    layers:
      '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    book:
      '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    upload:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    download:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${
    paths[name] || paths.grid
  }</svg>`;
}

function progressSummary() {
  const questions = allQuestions();
  const reviewed =
    questions.filter((question) => progress.reviews[question.id]).length;
  const due = getDueQuestions(questions, progress.reviews).length;
  const unseen = getNewQuestions(questions, progress.reviews).length;
  const accuracy = progress.stats.answered
    ? Math.round((progress.stats.correct / progress.stats.answered) * 100)
    : 0;
  return { questions, reviewed, due, unseen, accuracy };
}

function showToast(message) {
  toastMessage = message;
  window.clearTimeout(toastTimer);
  render();
  toastTimer = window.setTimeout(() => {
    toastMessage = "";
    render();
  }, 4200);
}

function setPage(page) {
  activePage = page;
  session = null;
  render();
}

function navItem(page, label, iconName, count = null) {
  return `<button class="nav-link ${
    activePage === page ? "active" : ""
  }" data-page="${page}">
    ${icon(iconName)}<span>${label}</span>${
    count === null ? "" : `<span class="nav-count">${count}</span>`
  }
  </button>`;
}

function shell(content) {
  const summary = progressSummary();
  return `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#" data-page="home" aria-label="Fieldnotes home">
          <span class="brand-mark">f.</span>
          <span class="brand-name">fieldnotes<span>STUDY STUDIO</span></span>
        </a>
        <div class="nav-caption">WORKSPACE</div>
        <nav class="main-nav" aria-label="Main navigation">
          ${navItem("home", "Overview", "grid")}
          ${navItem("study", "Study session", "layers", summary.due || null)}
          ${navItem("library", "Question bank", "book")}
          ${navItem("guide", "Course guide", "chart")}
          ${navItem("add", "Add questions", "plus")}
        </nav>
        <div class="sidebar-bottom">
          <div class="side-progress">
            <div class="side-progress-label"><span>Deck progress</span><span>${summary.reviewed}/${summary.questions.length}</span></div>
            <div class="mini-track"><span style="width:${
    summary.questions.length
      ? (summary.reviewed / summary.questions.length) * 100
      : 0
  }%"></span></div>
            <p>${summary.unseen} new · ${summary.due} due to review</p>
          </div>
          <div class="sidebar-note">Built for careful reading.<br /><span>Not a substitute for the source.</span></div>
        </div>
      </aside>
      <div class="workspace">
        <header class="topbar">
          <div class="crumb"><span>COURSE</span><span class="crumb-slash">/</span> PRIVACY &amp; DATA PROTECTION</div>
          <div class="topbar-right"><span class="today-label">${dateLabel}</span><button class="topbar-add" data-page="add">${
    icon("plus", 16)
  } Add question</button></div>
        </header>
        ${
    storageWarning
      ? `<div class="notice notice-warn" role="status">${
        escapeHTML(storageWarning)
      }</div>`
      : ""
  }
        <main class="content" id="main-content">${content}</main>
        <footer class="app-footer"><span>ADVANCED FOUNDATIONS OF LAW</span><span>COURSE EDITION · 2026–27</span></footer>
      </div>
      ${
    toastMessage
      ? `<div class="toast" role="status">${escapeHTML(toastMessage)}</div>`
      : ""
  }
    </div>`;
}

function pageHeader(kicker, title, description, extra = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${description}</p></div>${extra}</div>`;
}

function renderHome() {
  const summary = progressSummary();
  const completion = Math.round(
    (summary.reviewed / summary.questions.length) * 100,
  );
  const topics = [...new Set(seedQuestions.map((question) => question.topic))];
  return `
    ${
    pageHeader(
      "YOUR STUDY DESK",
      "Make the hard distinctions stick.",
      "A source-led practice space for privacy law, the EU AI Act, and AI safety.",
    )
  }
    <section class="welcome-card">
      <div class="welcome-copy">
        <span class="welcome-tag"><span class="live-dot"></span> YOUR COURSE, YOUR PACE</span>
        <h2>Advanced Foundations of Law<br />and Privacy Regulation</h2>
        <p>Recall the rule. Test the exception. Come back before you forget.</p>
        <button class="button button-light" data-page="study">Choose a study mode ${
    icon("arrow", 17)
  }</button>
      </div>
      <div class="welcome-index" aria-hidden="true">
        <span class="index-small">FIELD GUIDE <i>01 / 09</i></span>
        <div class="index-orbit orbit-one"></div><div class="index-orbit orbit-two"></div>
        <span class="index-number">30<span>/30</span></span>
        <span class="index-caption">STUDY TARGET<br />NOT A GUARANTEE</span>
        <span class="index-stamp">EU · GDPR</span>
      </div>
    </section>
    <section class="metric-grid" aria-label="Study statistics">
      <article class="metric-card"><span class="metric-label">Cards to review</span><strong>${summary.due}</strong><span class="metric-detail">${
    summary.due
      ? "Due now · keep your recall fresh"
      : "You're caught up on reviewed cards"
  }</span><span class="metric-icon">${icon("clock", 19)}</span></article>
      <article class="metric-card"><span class="metric-label">New cards</span><strong>${summary.unseen}</strong><span class="metric-detail">Unseen questions in your deck</span><span class="metric-icon">${
    icon("layers", 19)
  }</span></article>
      <article class="metric-card"><span class="metric-label">Recall accuracy</span><strong>${summary.accuracy}<small>%</small></strong><span class="metric-detail">${progress.stats.answered} responses recorded</span><span class="metric-icon">${
    icon("chart", 19)
  }</span></article>
      <article class="metric-card"><span class="metric-label">Study streak</span><strong>${progress.stats.streak}<small> day${
    progress.stats.streak === 1 ? "" : "s"
  }</small></strong><span class="metric-detail">A little, often, works</span><span class="metric-icon">${
    icon("check", 19)
  }</span></article>
    </section>
    <div class="section-row"><div><div class="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h2 class="section-title">Choose your session</h2></div><button class="text-button" data-page="study">All study modes ${
    icon("arrow", 15)
  }</button></div>
    <section class="mode-grid">
      <button class="mode-card mode-review" data-start="due">
        <span class="mode-icon">${
    icon("clock", 20)
  }</span><span class="mode-label">SPACED REVIEW</span><strong>Review due cards</strong><span class="mode-description">Revisit what you’ve learned, right when it matters.</span><span class="mode-link">${summary.due} due ${
    icon("arrow", 15)
  }</span>
      </button>
      <button class="mode-card" data-start="new">
        <span class="mode-icon"><span class="new-glyph">N</span></span><span class="mode-label">FIRST PASS</span><strong>Learn something new</strong><span class="mode-description">Build your foundation one clear concept at a time.</span><span class="mode-link">${summary.unseen} new ${
    icon("arrow", 15)
  }</span>
      </button>
      <button class="mode-card" data-start="exam">
        <span class="mode-icon">${
    icon("book", 20)
  }</span><span class="mode-label">CLOSED BOOK</span><strong>Exam practice</strong><span class="mode-description">Answer first. See your score and explanations at the end.</span><span class="mode-link">Start a mock ${
    icon("arrow", 15)
  }</span>
      </button>
    </section>
    <div class="section-row chapter-heading"><div><div class="eyebrow">THE WHOLE COURSE, IN NINE CHAPTERS</div><h2 class="section-title">Your course map</h2></div><button class="text-button" data-page="library">Browse questions ${
    icon("arrow", 15)
  }</button></div>
    <section class="chapter-grid">${
    courseChapters.map((chapter) => {
      const count = seedQuestions.filter((question) =>
        question.chapterId === chapter.number
      ).length;
      return `<button class="chapter-card" ${
        count
          ? `data-chapter="${escapeHTML(chapter.number)}" data-page="library"`
          : `data-page="guide"`
      }><span class="chapter-num">CH. ${chapter.number}</span><strong>${chapter.title}</strong><span class="chapter-bottom"><span>Pages ${chapter.pages}</span><span>${
        count ? `${count} cards` : "Guide & mock exams"
      }</span></span></button>`;
    }).join("")
  }</section>
    <p class="source-note"><strong>Source note</strong> — The textbook’s 175 multiple-choice questions and 14 case-study themes are included in source order with answer explanations and page references. Four MCQs have no reliable single answer in the supplied material and are shown as unscored. Supplemental practice questions are clearly labelled. This is educational material, not legal advice.</p>`;
}

function renderStudySetup() {
  const summary = progressSummary();
  const chapterQuestions = studyChapter
    ? summary.questions.filter((question) =>
      question.chapterId === studyChapter
    )
    : summary.questions;
  return `
    ${
    pageHeader(
      "STUDY SESSION",
      "Pick your pace.",
      "Choose a mode and a manageable set. Your review schedule stays saved on this device.",
    )
  }
    <div class="exam-size-row"><label for="chapter-filter">Chapter</label><select id="chapter-filter"><option value="">All chapters</option>${
    courseChapters.map((chapter) =>
      `<option value="${escapeHTML(chapter.number)}" ${
        studyChapter === chapter.number ? "selected" : ""
      } ${
        summary.questions.some((question) =>
            question.chapterId === chapter.number
          )
          ? ""
          : "disabled"
      }>Chapter ${escapeHTML(chapter.number)} · ${escapeHTML(chapter.title)}${
        summary.questions.some((question) =>
            question.chapterId === chapter.number
          )
          ? ""
          : " · guide only"
      }</option>`
    ).join("")
  }</select><label for="exam-count">Exam session length</label><select id="exam-count"><option value="10" ${
    examSize === "10" ? "selected" : ""
  }>10 questions</option><option value="20" ${
    examSize === "20" ? "selected" : ""
  }>20 questions</option><option value="40" ${
    examSize === "40" ? "selected" : ""
  }>40 questions</option><option value="all" ${
    examSize === "all" ? "selected" : ""
  }>All ${chapterQuestions.length} questions</option></select><span>Applies to exam mode</span></div>
    <section class="setup-grid">
      <button class="setup-card" data-start="due">
        <span class="setup-number">01</span><span class="eyebrow">SPACED REPETITION</span><h2>Review due</h2><p>Retrieve cards you’ve already studied. Rate how well you remembered to set the next review.</p><span class="setup-count">${summary.due} cards waiting</span><span class="setup-arrow">${
    icon("arrow", 18)
  }</span>
      </button>
      <button class="setup-card" data-start="new">
        <span class="setup-number">02</span><span class="eyebrow">LEARN NEW MATERIAL</span><h2>First pass</h2><p>Work through unseen cards with answer feedback, a source note, and your own recall rating.</p><span class="setup-count">${summary.unseen} cards not seen</span><span class="setup-arrow">${
    icon("arrow", 18)
  }</span>
      </button>
      <button class="setup-card setup-exam" data-start="exam">
        <span class="setup-number">03</span><span class="eyebrow">CLOSED-BOOK PRACTICE</span><h2>Exam mode</h2><p>Answer a shuffled set without hints. Score and explanations appear after your final answer.</p><span class="setup-count">Choose 10, 20, or all cards</span><span class="setup-arrow">${
    icon("arrow", 18)
  }</span>
      </button>
    </section>
    <div class="section-row"><div><div class="eyebrow">PRACTICE AS PRINTED</div><h2 class="section-title">Textbook mock exams</h2></div><span class="result-count">20 questions each · p. 66</span></div>
    <section class="mock-grid"><button class="button button-outline" data-mock="A">Start textbook mock A ${
    icon("arrow", 15)
  }</button><button class="button button-outline" data-mock="B">Start textbook mock B ${
    icon("arrow", 15)
  }</button></section>
    <div class="study-tip"><span>${
    icon("check", 18)
  }</span><p><strong>Make retrieval count.</strong> In study mode, choose a rating based on how well you recalled the answer—not just whether the option looked familiar.</p></div>`;
}

function startSession(mode, count = 10, mockId = "") {
  let questions = allQuestions();
  if (studyChapter && !mockId) {
    questions = questions.filter((question) =>
      question.chapterId === studyChapter
    );
  }
  if (mockId) {
    const byDisplayId = new Map(
      questions.map((question) => [question.displayId, question]),
    );
    questions = mockExams[mockId].map((id) => byDisplayId.get(id)).filter(
      Boolean,
    );
    mode = "exam";
  }
  let pool;
  if (mode === "due") pool = getDueQuestions(questions, progress.reviews);
  else if (mode === "new") pool = getNewQuestions(questions, progress.reviews);
  else pool = questions;

  if (!pool.length) {
    showToast(
      mode === "due"
        ? "No reviewed cards are due right now. Try a first pass or exam practice."
        : "You’ve seen every card. Add questions or start an exam.",
    );
    return;
  }

  const sortedPool = mode === "new"
    ? [...pool].sort((a, b) =>
      (a.sourceOrder ?? Infinity) - (b.sourceOrder ?? Infinity)
    )
    : pool;
  const picked = (mode === "exam" ? shuffle(sortedPool) : sortedPool).slice(
    0,
    count === "all"
      ? sortedPool.length
      : Math.min(Number(count), sortedPool.length),
  );
  session = {
    mode,
    questions: picked.map((question) => ({
      question,
      order: shuffle([0, 1, 2, 3]),
    })),
    index: 0,
    selected: null,
    results: [],
    answered: false,
    finished: false,
  };
  activePage = "study";
  render();
}

function answerFeedback(question, selectedIndex, order) {
  if (question.unscored) {
    return `<div class="answer-feedback feedback-unscored" role="status">
      <div class="feedback-head"><strong>Not scored — source question flagged as ambiguous</strong></div>
      <p>${
      escapeHTML(
        question.answerNote ||
          "The source does not provide a reliable single answer.",
      )
    }</p>
      <p>${escapeHTML(question.explanation || "")}</p>
      ${
      question.authority
        ? `<span class="source-reference">${
          escapeHTML(question.authority)
        }</span>`
        : ""
    }
    </div>`;
  }
  const isCorrect = order[selectedIndex] === question.answer;
  return `<div class="answer-feedback ${
    isCorrect ? "feedback-correct" : "feedback-incorrect"
  }" role="status">
    <div class="feedback-head">${
    icon(isCorrect ? "check" : "close", 18)
  }<strong>${isCorrect ? "That’s right." : "Not quite."}</strong></div>
    ${
    !isCorrect
      ? `<p class="correct-answer">Correct answer: <strong>${
        escapeHTML(question.options[question.answer])
      }</strong></p>`
      : ""
  }
    <p>${
    escapeHTML(
      question.explanation ||
        "Review the cited material for the reasoning behind this answer.",
    )
  }</p>
    ${
    question.source
      ? `<span class="source-reference">${escapeHTML(question.source)}</span>`
      : ""
  }
  </div>`;
}

function renderActiveStudy() {
  if (session.finished) return renderSessionResults();
  const item = session.questions[session.index];
  if (!item) return renderStudySetup();
  const { question, order } = item;
  const selectedIsCorrect = question.unscored || session.selected === null
    ? false
    : order[session.selected] === question.answer;
  const progressPercent =
    ((session.index + (session.answered ? 1 : 0)) / session.questions.length) *
    100;
  const options = order.map((originalIndex, shownIndex) => {
    let className = "answer-option";
    if (session.selected === shownIndex) className += " selected";
    if (
      session.answered && !question.unscored &&
      originalIndex === question.answer
    ) {
      className += " option-correct";
    }
    if (
      session.answered && !question.unscored &&
      session.selected === shownIndex && !selectedIsCorrect
    ) className += " option-wrong";
    return `<button class="${className}" data-answer="${shownIndex}" ${
      session.answered ? "disabled" : ""
    }>
      <span class="answer-letter">${
      String.fromCharCode(65 + shownIndex)
    }</span><span>${escapeHTML(question.options[originalIndex])}</span>
      ${
      session.answered && !question.unscored &&
        originalIndex === question.answer
        ? `<span class="option-check">${icon("check", 17)}</span>`
        : ""
    }
    </button>`;
  }).join("");
  const isExam = session.mode === "exam";
  return `
    <div class="study-toolbar"><button class="back-button" data-action="exit-session">${
    icon("close", 17)
  } Exit session</button><span class="session-mode">${
    question.displayId
      ? `${escapeHTML(question.displayId)} · ${
        question.unscored
          ? "UNSCORED SOURCE ITEM"
          : isExam
          ? "Select one answer"
          : session.answered
          ? "ANSWER REVEALED"
          : "CHOOSE THE BEST ANSWER"
      }`
      : isExam
      ? "CLOSED-BOOK EXAM"
      : session.mode === "due"
      ? "SPACED REVIEW"
      : "FIRST PASS"
  }</span><span class="session-index">${
    session.index + 1
  } <span>of</span> ${session.questions.length}</span></div>
    <div class="session-track"><span style="width:${progressPercent}%"></span></div>
    <section class="question-panel">
      <div class="question-meta"><span class="topic-chip">${
    escapeHTML(question.topic)
  }</span><span>${
    isExam
      ? "Select one answer"
      : session.answered
      ? "ANSWER REVEALED"
      : "CHOOSE THE BEST ANSWER"
  }</span></div>
      <h1 class="question-prompt">${escapeHTML(question.question)}</h1>
      <div class="answer-list">${options}</div>
      ${
    session.answered && !isExam
      ? answerFeedback(question, session.selected, order)
      : ""
  }
      ${
    isExam && session.selected !== null && !session.answered
      ? `<p class="exam-selected-note">Answer selected. You’ll see feedback when you submit the exam.</p>`
      : ""
  }
      <div class="question-actions">
        ${
    !isExam && !session.answered
      ? `<span class="action-hint">Take a moment. You can’t change your answer once it’s revealed.</span><button class="button button-primary" data-action="reveal" ${
        session.selected === null ? "disabled" : ""
      }>Check answer ${icon("arrow", 16)}</button>`
      : ""
  }
        ${
    !isExam && session.answered
      ? `<span class="action-hint">How well did you recall it?</span><div class="rating-actions">
          <button class="rate-button rate-again" data-rate="again"><strong>Again</strong><span>10 min</span></button>
          <button class="rate-button" data-rate="hard"><strong>Hard</strong><span>${
        ratingDue("hard")
      }</span></button>
          <button class="rate-button" data-rate="good"><strong>Good</strong><span>${
        ratingDue("good")
      }</span></button>
          <button class="rate-button rate-easy" data-rate="easy"><strong>Easy</strong><span>${
        ratingDue("easy")
      }</span></button>
        </div>`
      : ""
  }
        ${
    isExam
      ? `<span class="action-hint">Feedback is held until you finish.</span><button class="button button-primary" data-action="${
        session.index === session.questions.length - 1
          ? "finish-exam"
          : "exam-next"
      }" ${session.selected === null ? "disabled" : ""}>${
        session.index === session.questions.length - 1
          ? "Finish exam"
          : "Next question"
      } ${icon("arrow", 16)}</button>`
      : ""
  }
      </div>
    </section>
    <div class="question-footnote"><span>${
    question.displayId
      ? `${escapeHTML(question.displayId)} · PDF p. ${question.sourcePage} · ${
        escapeHTML(question.sourceLabel || "")
      }`
      : "SUPPLEMENTAL PRACTICE"
  }</span><span>Educational use only · verify the current official text</span></div>`;
}

function ratingDue(rating) {
  const item = session.questions[session.index];
  const existing = progress.reviews[item.question.id];
  if (rating === "hard") {
    return existing
      ? `${Math.max(1, Math.round(existing.interval * 1.2))} day${
        Math.max(1, Math.round(existing.interval * 1.2)) === 1 ? "" : "s"
      }`
      : "1 day";
  }
  if (rating === "good") {
    return existing?.repetitions === 1
      ? "3 days"
      : existing?.interval
      ? `${Math.max(1, Math.round(existing.interval * existing.ease))} days`
      : "1 day";
  }
  if (rating === "easy") {
    return existing?.interval
      ? `${
        Math.max(4, Math.round(existing.interval * existing.ease * 1.3))
      } days`
      : "4 days";
  }
  return "10 min";
}

function finishStudyCard(rating) {
  const item = session.questions[session.index];
  const isCorrect = item.question.unscored
    ? null
    : item.order[session.selected] === item.question.answer;
  progress = recordAnswer(progress, item.question.id, isCorrect, rating);
  session.results.push({
    id: item.question.id,
    selected: item.order[session.selected],
    correct: isCorrect,
  });
  saveProgress();
  session.index += 1;
  session.selected = null;
  session.answered = false;
  if (session.index >= session.questions.length) session.finished = true;
  render();
}

function finishExam() {
  const results = session.results;
  results.forEach((result, index) => {
    const item = session.questions.find(({ question }) =>
      question.id === result.id
    );
    const isCorrect = item.question.unscored
      ? null
      : result.selected === item.question.answer;
    progress = recordAnswer(
      progress,
      item.question.id,
      isCorrect,
      isCorrect ? "good" : "again",
      Date.now() + index,
    );
    result.correct = isCorrect;
  });
  saveProgress();
  session.finished = true;
  render();
}

function renderSessionResults() {
  const results = session.results;
  const scoredResults = results.filter((result) => result.correct !== null);
  const correct = scoredResults.filter((result) => result.correct).length;
  const unscored = results.length - scoredResults.length;
  const percentage = scoredResults.length
    ? Math.round((correct / scoredResults.length) * 100)
    : 0;
  return `
    ${
    pageHeader(
      "SESSION COMPLETE",
      "A little wiser.",
      "Your answers and source notes are ready to review.",
    )
  }
    <section class="result-hero">
      <div class="result-ring"><strong>${percentage}<small>%</small></strong><span>RECALL</span></div>
      <div><span class="eyebrow">${
    session.mode === "exam"
      ? "EXAM PRACTICE"
      : session.mode === "due"
      ? "SPACED REVIEW"
      : "FIRST PASS"
  }</span><h2>${correct} of ${scoredResults.length} scored correct</h2><p>${
    session.mode === "exam"
      ? `Missed answers have been scheduled to come back sooner; correct answers move forward in your review plan.${
        unscored
          ? ` ${unscored} ambiguous source item${
            unscored === 1 ? " was" : "s were"
          } excluded from scoring.`
          : ""
      }`
      : "Your recall ratings are saved. The cards you found difficult will return sooner."
  }</p><button class="button button-primary" data-action="back-home">Back to overview ${
    icon("arrow", 16)
  }</button></div>
    </section>
    <div class="section-row"><div><div class="eyebrow">ANSWER REVIEW</div><h2 class="section-title">Take the learning with you</h2></div><span class="result-count">${results.length} questions</span></div>
    <section class="result-list">${
    results.map((result, index) => {
      const question = allQuestions().find((card) => card.id === result.id);
      return `<article class="result-item"><div class="result-item-number ${
        result.correct === true
          ? "result-ok"
          : result.correct === null
          ? "result-unscored"
          : "result-no"
      }">${
        result.correct === true
          ? icon("check", 16)
          : result.correct === null
          ? "—"
          : index + 1
      }</div><div class="result-item-body"><span class="topic-chip">${
        escapeHTML(question.topic)
      }</span><h3>${escapeHTML(question.question)}</h3><p class="${
        result.correct === true
          ? "result-answer-ok"
          : result.correct === null
          ? "result-answer-unscored"
          : "result-answer-no"
      }">${
        result.correct === true
          ? "Correct"
          : result.correct === null
          ? "Not scored — source question flagged as ambiguous"
          : `Your answer: ${escapeHTML(question.options[result.selected])}`
      }${
        result.correct === false
          ? ` · Correct: ${escapeHTML(question.options[question.answer])}`
          : ""
      }</p><p class="result-explanation">${
        escapeHTML(question.explanation)
      }</p>${
        question.displayId
          ? `<span class="source-reference">${
            escapeHTML(question.displayId)
          } · PDF p. ${question.sourcePage} · ${
            escapeHTML(question.sourceLabel || "")
          }</span>`
          : question.source
          ? `<span class="source-reference">${
            escapeHTML(question.source)
          }</span>`
          : ""
      }</div></article>`;
    }).join("")
  }</section>`;
}

function renderLibrary() {
  const questions = allQuestions();
  const topics = [...new Set(questions.map((question) => question.topic))];
  const search = document.querySelector("#question-search")?.value || "";
  const selectedTopic = document.querySelector("#topic-filter")?.value || "";
  const selectedChapter = document.querySelector("#library-chapter")?.value ||
    libraryChapter;
  const filtered = questions.filter((question) => {
    const matchesText =
      `${question.question} ${question.topic} ${question.source} ${
        question.authority || ""
      } ${question.displayId || ""} ${question.sourceLabel || ""}`
        .toLocaleLowerCase().includes(search.toLocaleLowerCase());
    return matchesText &&
      (!selectedTopic || question.topic === selectedTopic) &&
      (!selectedChapter || question.chapterId === selectedChapter);
  });
  return `
    ${
    pageHeader(
      "QUESTION BANK",
      "A library for the long game.",
      `${questions.length} questions · 175 textbook MCQs · 14 case studies · your own additions stay private to this browser.`,
    )
  }
    <div class="library-tools"><label class="search-box">${
    icon("search", 17)
  }<input id="question-search" type="search" placeholder="Search a topic, rule, or question" value="${
    escapeHTML(search)
  }" /></label><select id="topic-filter" aria-label="Filter by topic"><option value="">All course topics</option>${
    topics.map((topic) =>
      `<option value="${escapeHTML(topic)}" ${
        selectedTopic === topic ? "selected" : ""
      }>${escapeHTML(topic)}</option>`
    ).join("")
  }</select><select id="library-chapter" aria-label="Filter by chapter"><option value="">All chapters</option>${
    courseChapters.map((chapter) =>
      `<option value="${escapeHTML(chapter.number)}" ${
        selectedChapter === chapter.number ? "selected" : ""
      }>Chapter ${escapeHTML(chapter.number)}</option>`
    ).join("")
  }</select><button class="button button-outline" data-action="export-deck" ${
    progress.customQuestions.length ? "" : "disabled"
  }>${
    icon("download", 15)
  } Export my deck</button><button class="button button-outline" data-page="add">${
    icon("plus", 16)
  } Add / import</button></div>
    <div class="library-count">SHOWING ${filtered.length} OF ${questions.length} QUESTIONS</div>
    <section class="library-list">${
    filtered.length
      ? filtered.map((question, index) =>
        `<article class="library-item"><div class="library-item-num">${
          String(index + 1).padStart(2, "0")
        }</div><div class="library-item-content"><div class="library-item-meta">${
          question.displayId
            ? `<span class="topic-chip">${
              escapeHTML(question.displayId)
            }</span>`
            : ""
        }<span class="topic-chip">${escapeHTML(question.topic)}</span>${
          question.unscored
            ? `<span class="review-state">Unscored source item</span>`
            : ""
        }${
          progress.reviews[question.id]
            ? `<span class="review-state">Reviewed · ${
              relativeDue(progress.reviews[question.id].due)
            }</span>`
            : `<span class="review-state review-new">New card</span>`
        }</div><h2>${escapeHTML(question.question)}</h2><details><summary>${
          question.unscored
            ? "Show source ambiguity note &amp; explanation"
            : "Show answer &amp; explanation"
        }</summary><div class="library-answer">${
          question.unscored
            ? `<strong>Not scored · ${
              escapeHTML(
                question.answerNote || "No reliable single answer supplied.",
              )
            }</strong>`
            : `<strong>${String.fromCharCode(65 + question.answer)}. ${
              escapeHTML(question.options[question.answer])
            }</strong>`
        }<p>${escapeHTML(question.explanation)}</p>${
          question.authority
            ? `<span class="source-reference">${
              escapeHTML(question.authority)
            }</span>`
            : ""
        }${
          question.displayId
            ? `<span class="source-reference">${
              escapeHTML(question.displayId)
            } · PDF p. ${question.sourcePage} · ${
              escapeHTML(question.sourceLabel || "")
            }</span>`
            : question.source
            ? `<span class="source-reference">${
              escapeHTML(question.source)
            }</span>`
            : ""
        }</div></details></div>${
          progress.customQuestions.some((custom) => custom.id === question.id)
            ? `<button class="icon-button" data-delete-question="${
              escapeHTML(question.id)
            }" aria-label="Delete custom question">${
              icon("close", 16)
            }</button>`
            : ""
        }</article>`
      ).join("")
      : `<div class="empty-state"><span class="empty-mark">${
        icon("search", 22)
      }</span><h2>No questions found</h2><p>Try a different search or course topic.</p></div>`
  }</section>`;
}

function renderGuide() {
  const mockCards = Object.entries(mockExams).map(([name, ids]) =>
    `<article class="guide-card"><span class="eyebrow">MOCK EXAM ${name} · TEXTBOOK P. 66</span><p>${
      ids.map(escapeHTML).join(" · ")
    }</p></article>`
  ).join("");
  return `
    ${
    pageHeader(
      "TEXTBOOK COMPANION",
      "The whole course, systematically.",
      "Chapter map, key statutory routes, application dates, exam reminders and all 14 case-study prompts with the supplied model answers.",
    )
  }
    <section class="guide-section">
      <div class="section-row"><div><div class="eyebrow">FAST REFERENCE</div><h2 class="section-title">EU AI Act article map</h2></div></div>
      <div class="guide-grid">${
    aiActMap.map((item) =>
      `<article class="guide-card"><strong>${
        escapeHTML(item.article)
      }</strong><p>${escapeHTML(item.function)}</p></article>`
    ).join("")
  }</div>
    </section>
    <section class="guide-section">
      <div class="section-row"><div><div class="eyebrow">DATA PROTECTION ROUTE</div><h2 class="section-title">GDPR &amp; legal foundations</h2></div></div>
      <div class="guide-grid">${
    gdprMap.map((item) =>
      `<article class="guide-card"><strong>${
        escapeHTML(item.article)
      }</strong><p>${escapeHTML(item.function)}</p></article>`
    ).join("")
  }</div>
    </section>
    <section class="guide-section">
      <div class="section-row"><div><div class="eyebrow">PHASED APPLICATION</div><h2 class="section-title">Dates to keep distinct</h2></div></div>
      <div class="timeline-list">${
    applicationDates.map((item) =>
      `<article class="timeline-item"><strong>${
        escapeHTML(item.date)
      }</strong><p>${escapeHTML(item.event)}</p></article>`
    ).join("")
  }</div>
    </section>
    <section class="guide-section">
      <div class="section-row"><div><div class="eyebrow">COMMON EXAM TRAPS</div><h2 class="section-title">Rapid distinctions</h2></div></div>
      <div class="guide-grid">${
    rapidDistinctions.map((item) =>
      `<article class="guide-card"><strong>${
        escapeHTML(item.left)
      } <span>vs.</span> ${escapeHTML(item.right)}</strong><p>${
        escapeHTML(item.takeaway)
      }</p></article>`
    ).join("")
  }</div>
    </section>
    <section class="guide-section">
      <div class="section-row"><div><div class="eyebrow">FINAL REVIEW</div><h2 class="section-title">Exam checklist</h2></div></div>
      <ol class="guide-checklist">${
    examChecklist.map((item) => `<li>${escapeHTML(item)}</li>`).join("")
  }</ol>
      <div class="mock-grid">${mockCards}</div>
    </section>
    <section class="guide-section case-studies">
      <div class="section-row"><div><div class="eyebrow">CHAPTER VIII · TEXTBOOK PP. 58–65</div><h2 class="section-title">14 case-study themes</h2><p class="guide-intro">Each case includes the textbook prompt, its complete model answer, and the original strong-answer checklist where supplied.</p></div><span class="result-count">${textbookCases.length} cases</span></div>
      ${
    textbookCases.map((item) =>
      `<details class="case-card"><summary><span class="case-number">CASE ${
        String(item.number).padStart(2, "0")
      } · PDF P. ${item.sourcePage}</span><strong>${
        escapeHTML(item.title)
      }</strong><span class="case-toggle">Open prompt and model answer</span></summary><div class="case-body"><h3>Case prompt</h3><p>${
        escapeHTML(item.question)
      }</p><h3>Model answer</h3><p>${
        escapeHTML(item.modelAnswer)
      }</p><h3>What a strong answer must include</h3><p>${
        escapeHTML(item.keyPoints)
      }</p><span class="source-reference">${
        escapeHTML(item.source)
      }</span></div></details>`
    ).join("")
  }
    </section>
    <p class="source-note"><strong>Educational use only.</strong> This companion reproduces the supplied course material for study, not legal advice. Check cited pages and the current official legal text; dates and rules may change.</p>`;
}

function relativeDue(timestamp) {
  if (timestamp <= Date.now()) return "Due now";
  const days = Math.ceil((timestamp - Date.now()) / (24 * 60 * 60 * 1000));
  return days === 1 ? "Due tomorrow" : `Due in ${days} days`;
}

function renderAdd() {
  return `
    ${
    pageHeader(
      "MAKE IT YOURS",
      "Bring your questions in.",
      "Add a question by hand or import a CSV / JSON deck. Your question bank is saved in this browser.",
    )
  }
    <div class="add-layout">
      <section class="form-panel">
        <div class="panel-top"><span class="panel-icon">${
    icon("plus", 19)
  }</span><div><h2>Write a question</h2><p>Four options · one best answer</p></div></div>
        <form id="question-form">
          <label class="field-label" for="question-text">Question</label><textarea id="question-text" name="question" rows="3" placeholder="Write the question in your own words…" required></textarea>
          <div class="field-label options-label">Answer choices <span>Select the correct answer</span></div>
          <div class="choice-fields">${
    ["A", "B", "C", "D"].map((letter, index) =>
      `<label class="choice-field"><input type="radio" name="correct" value="${index}" ${
        index === 0 ? "checked" : ""
      } aria-label="Mark option ${letter} as correct" /><span class="choice-letter">${letter}</span><input type="text" name="option${index}" placeholder="Option ${letter}" required /></label>`
    ).join("")
  }</div>
          <div class="form-two-col"><label><span class="field-label">Topic</span><input type="text" name="topic" placeholder="e.g. GDPR" /></label><label><span class="field-label">Source / page <span class="optional">(optional)</span></span><input type="text" name="source" placeholder="e.g. Lecture 3, slide 12" /></label></div>
          <label class="field-label" for="explanation">Explanation <span class="optional">(optional, but useful)</span></label><textarea id="explanation" name="explanation" rows="2" placeholder="Why is this answer right? Which distinction matters?"></textarea>
          <button class="button button-primary button-wide" type="submit">Save to my question bank ${
    icon("arrow", 16)
  }</button>
        </form>
      </section>
      <aside class="import-panel">
        <div class="eyebrow">ALREADY HAVE A DECK?</div><h2>Bring it with you.</h2><p>Import questions in one go. Existing cards stay as they are; duplicates are skipped.</p>
        <label class="import-drop" for="import-file"><span class="import-icon">${
    icon("upload", 21)
  }</span><strong>Choose a CSV or JSON file</strong><span>Nothing is uploaded to a server</span><input id="import-file" type="file" accept=".csv,.json,application/json,text/csv" /></label>
        <div class="format-note"><strong>CSV format</strong><code>question, optionA, optionB, optionC, optionD, answer, explanation, topic, source</code><span>Use A–D or 0–3 in the <code>answer</code> column. Quote fields containing commas.</span></div>
        <div class="format-note"><strong>JSON format</strong><code>[{"question":"…","options":["A","B","C","D"],"answer":0}]</code><span>Or provide an object with a <code>questions</code> array. Answer is zero-based or A–D.</span></div>
        <button class="text-button template-button" data-action="download-template">${
    icon("download", 15)
  } Download a CSV template</button>
      </aside>
    </div>
    <div class="privacy-note"><span>LOCAL BY DEFAULT</span> Your question bank and review history are stored in this browser only. Use export in the question bank to keep a backup.</div>`;
}

function render() {
  const content = session
    ? renderActiveStudy()
    : activePage === "study"
    ? renderStudySetup()
    : activePage === "library"
    ? renderLibrary()
    : activePage === "guide"
    ? renderGuide()
    : activePage === "add"
    ? renderAdd()
    : renderHome();
  app.innerHTML = shell(content);
}

function addQuestions(incoming) {
  const currentQuestions = allQuestions();
  const existing = new Set(currentQuestions.map(fingerprintQuestion));
  const unique = [];
  for (const question of incoming) {
    const fingerprint = fingerprintQuestion(question);
    if (existing.has(fingerprint)) continue;
    existing.add(fingerprint);
    unique.push(question);
  }
  const skipped = incoming.length - unique.length;
  if (!unique.length) {
    showToast(
      `No new questions were added: ${skipped} duplicate question${
        skipped === 1 ? "" : "s"
      } skipped.`,
    );
    return { added: 0, skipped };
  }
  const usedIds = new Set(currentQuestions.map((question) => question.id));
  const identified = addQuestionIds(unique).map((question) => {
    if (!usedIds.has(question.id)) {
      usedIds.add(question.id);
      return question;
    }
    let id = `user-${crypto.randomUUID()}`;
    while (usedIds.has(id)) id = `user-${crypto.randomUUID()}`;
    usedIds.add(id);
    return { ...question, id };
  });
  progress.customQuestions = [
    ...progress.customQuestions,
    ...identified,
  ];
  saveProgress();
  return { added: unique.length, skipped };
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadTemplate() {
  const rows = [
    [
      "question",
      "optionA",
      "optionB",
      "optionC",
      "optionD",
      "answer",
      "explanation",
      "topic",
      "source",
    ],
    [
      "Which principle limits data to what is necessary?",
      "Purpose limitation",
      "Data minimisation",
      "Accuracy",
      "Storage limitation",
      "B",
      "Keep only data adequate, relevant, and necessary for the purpose.",
      "GDPR",
      "Course notes",
    ],
  ];
  downloadFile(
    "fieldnotes-question-template.csv",
    rows.map((row) => row.map(csvCell).join(",")).join("\n"),
    "text/csv",
  );
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

document.addEventListener("click", (event) => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    event.preventDefault();
    if (pageButton.dataset.chapter) {
      libraryChapter = pageButton.dataset.chapter;
    }
    setPage(pageButton.dataset.page);
    return;
  }

  const mockButton = event.target.closest("[data-mock]");
  if (mockButton) {
    startSession("exam", 20, mockButton.dataset.mock);
    return;
  }

  const startButton = event.target.closest("[data-start]");
  if (startButton) {
    const count = startButton.dataset.start === "exam"
      ? document.querySelector("#exam-count")?.value || "10"
      : 10;
    startSession(startButton.dataset.start, count);
    return;
  }

  const answerButton = event.target.closest("[data-answer]");
  if (answerButton && session && !session.answered) {
    session.selected = Number(answerButton.dataset.answer);
    render();
    return;
  }

  const rateButton = event.target.closest("[data-rate]");
  if (rateButton && session?.mode !== "exam" && session?.selected !== null) {
    finishStudyCard(rateButton.dataset.rate);
    return;
  }

  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "reveal" && session?.selected !== null) {
    session.answered = true;
    render();
  } else if (action === "exam-next" && session?.selected !== null) {
    const item = session.questions[session.index];
    session.results.push({
      id: item.question.id,
      selected: item.order[session.selected],
    });
    session.index += 1;
    session.selected = null;
    if (session.index >= session.questions.length) session.finished = true;
    render();
  } else if (action === "finish-exam" && session?.selected !== null) {
    const item = session.questions[session.index];
    session.results.push({
      id: item.question.id,
      selected: item.order[session.selected],
    });
    finishExam();
  } else if (action === "exit-session") {
    session = null;
    render();
  } else if (action === "back-home") {
    session = null;
    activePage = "home";
    render();
  } else if (action === "download-template") {
    downloadTemplate();
  } else if (action === "export-deck") {
    if (progress.customQuestions.length) {
      downloadFile(
        "fieldnotes-my-questions.json",
        JSON.stringify({ questions: progress.customQuestions }, null, 2),
        "application/json",
      );
    }
  }

  const deleteButton = event.target.closest("[data-delete-question]");
  if (deleteButton) {
    const id = deleteButton.dataset.deleteQuestion;
    const question = progress.customQuestions.find((item) => item.id === id);
    if (
      question &&
      window.confirm(
        `Delete “${question.question}” from your question bank? Its review history will also be removed.`,
      )
    ) {
      progress.customQuestions = progress.customQuestions.filter((item) =>
        item.id !== id
      );
      delete progress.reviews[id];
      saveProgress();
      render();
    }
  }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "import-file" && event.target.files?.[0]) {
    const file = event.target.files[0];
    const type = file.name.toLocaleLowerCase().endsWith(".csv")
      ? "csv"
      : "json";
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const questions = parseImport(String(reader.result), type);
        const { added, skipped } = addQuestions(questions);
        if (added) {
          activePage = "library";
          showToast(
            `Imported ${added} question${added === 1 ? "" : "s"}${
              skipped
                ? `; skipped ${skipped} duplicate${skipped === 1 ? "" : "s"}`
                : ""
            }.`,
          );
        }
      } catch (error) {
        showToast(`Import failed. ${error.message}`);
      }
    };
    reader.onerror = () => showToast("The selected file could not be read.");
    reader.readAsText(file);
  }
  if (event.target.id === "topic-filter") render();
  if (event.target.id === "library-chapter") {
    libraryChapter = event.target.value;
    render();
  }
  if (event.target.id === "chapter-filter") {
    studyChapter = event.target.value;
    render();
  }
  if (event.target.id === "exam-count") examSize = event.target.value;
});

document.addEventListener("input", (event) => {
  if (event.target.id === "question-search") {
    const position = event.target.selectionStart;
    render();
    const search = document.querySelector("#question-search");
    search.focus();
    search.setSelectionRange(position, position);
  }
});

document.addEventListener("submit", (event) => {
  if (event.target.id !== "question-form") return;
  event.preventDefault();
  const form = new FormData(event.target);
  const raw = {
    question: form.get("question"),
    options: [0, 1, 2, 3].map((index) => form.get(`option${index}`)),
    answer: Number(form.get("correct")),
    explanation: form.get("explanation"),
    topic: form.get("topic"),
    source: form.get("source"),
  };
  const result = validateQuestion(raw);
  if (!result.valid) {
    showToast(result.errors.join(" "));
    return;
  }
  const { added } = addQuestions([result.question]);
  if (added) {
    activePage = "library";
    showToast("Question added to your bank.");
  }
});

render();
