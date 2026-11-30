import test from "node:test";
import assert from "node:assert/strict";
import { courseChapters, seedQuestions } from "../src/questions.js";
import {
  textbookCases,
  textbookQuestions,
} from "../src/data/textbookContent.js";
import { mockExams } from "../src/data/courseGuide.js";
import {
  createEmptyProgress,
  getDueQuestions,
  getNewQuestions,
  parseCSV,
  parseImport,
  rateCard,
  recordAnswer,
  validateQuestion,
} from "../src/study.js";

test("the complete textbook bank and supplemental cards have valid unique IDs", () => {
  assert.equal(textbookQuestions.length, 175);
  assert.equal(textbookCases.length, 14);
  assert.equal(seedQuestions.length, 239);
  assert.equal(
    seedQuestions.filter((question) => question.origin === "supplemental")
      .length,
    64,
  );
  assert.equal(
    new Set(seedQuestions.map((question) => question.id)).size,
    seedQuestions.length,
  );
  for (const question of seedQuestions) {
    assert.equal(validateQuestion(question).valid, true, question.id);
  }
  for (const question of textbookQuestions) {
    assert.match(question.displayId, /^Q\d{3}$/);
    assert.ok(Number.isInteger(question.sourcePage), question.displayId);
    assert.ok(question.explanation, question.displayId);
    assert.ok(question.authority, question.displayId);
  }
  for (const item of textbookCases) {
    assert.ok(item.question, item.id);
    assert.ok(item.modelAnswer, item.id);
    assert.ok(item.keyPoints, item.id);
    assert.ok(item.source, item.id);
  }
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(mockExams).map(([name, ids]) => [name, ids.length]),
    ),
    { A: 20, B: 20 },
  );
  const displayIds = new Set(
    textbookQuestions.map((question) => question.displayId),
  );
  assert.ok(Object.values(mockExams).flat().every((id) => displayIds.has(id)));
  assert.equal(courseChapters.length, 9);
  assert.equal(
    seedQuestions.filter((question) => question.topic === "Case application")
      .length,
    14,
  );
});

test("source questions without a reliable key remain unscored", () => {
  const unscored = textbookQuestions.filter((question) => question.unscored);
  assert.deepEqual(unscored.map((question) => question.displayId), [
    "Q002",
    "Q010",
    "Q076",
    "Q077",
  ]);
  assert.ok(unscored.every((question) => question.answer === null));
  assert.ok(unscored.every((question) => validateQuestion(question).valid));
});

test("a new question schedules its first successful review for one day", () => {
  const now = Date.UTC(2026, 10, 26, 12);
  assert.equal(rateCard({}, "good", now).due, now + 24 * 60 * 60 * 1000);
  assert.equal(rateCard({}, "good", now).interval, 1);
});

test("again schedules a short relearn and counts a lapse", () => {
  const now = Date.UTC(2026, 10, 26, 12);
  const state = rateCard(
    { interval: 4, ease: 2.5, repetitions: 2 },
    "again",
    now,
  );
  assert.equal(state.due, now + 10 * 60 * 1000);
  assert.equal(state.repetitions, 0);
  assert.equal(state.lapses, 1);
  assert.equal(state.ease, 2.3);
});

test("due and unseen cards are selected independently", () => {
  const questions = [{ id: "due" }, { id: "future" }, { id: "new" }];
  const reviews = { due: { due: 50 }, future: { due: 150 } };
  assert.deepEqual(
    getDueQuestions(questions, reviews, 100).map(({ id }) => id),
    ["due"],
  );
  assert.deepEqual(getNewQuestions(questions, reviews).map(({ id }) => id), [
    "new",
  ]);
});

test("CSV import supports quoted commas and answer letters", () => {
  const [record] = parseCSV(
    'question,optionA,optionB,optionC,optionD,answer,explanation,topic,source\n"What does Article 6 do?","A, first","B","C","D","A","A, because it sets lawful bases.","GDPR","p. 5"',
  );
  assert.equal(record.question, "What does Article 6 do?");
  assert.equal(record.options[0], "A, first");
  assert.equal(record.answer, 0);
  assert.equal(record.explanation, "A, because it sets lawful bases.");
});

test("JSON import accepts letter answers and rejects malformed decks", () => {
  const [record] = parseImport(JSON.stringify([{
    question: "Test question?",
    options: ["One", "Two", "Three", "Four"],
    answer: "C",
  }]));
  assert.equal(record.answer, 2);
  assert.throws(
    () => parseImport('{"question":"not a deck"}'),
    /questions array/,
  );
  assert.throws(
    () =>
      parseImport(
        JSON.stringify([{
          question: "Bad?",
          options: ["Only one"],
          answer: 0,
        }]),
      ),
    /exactly four/,
  );
});

test("validation requires four distinct choices and a valid answer index", () => {
  const result = validateQuestion({
    question: "Question?",
    options: ["Same", "Same", "Other", "Choice"],
    answer: 4,
  });
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 2);
});

test("recording answers updates accuracy and daily streaks without losing reviews", () => {
  const firstDay = Date.UTC(2026, 10, 26, 12);
  let progress = recordAnswer(
    createEmptyProgress(),
    "one",
    true,
    "good",
    firstDay,
  );
  progress = recordAnswer(progress, "two", false, "again", firstDay + 1000);
  assert.equal(progress.stats.answered, 2);
  assert.equal(progress.stats.correct, 1);
  assert.equal(progress.stats.streak, 1);
  assert.ok(progress.reviews.one);
  const nextDay = recordAnswer(
    progress,
    "three",
    true,
    "good",
    firstDay + 24 * 60 * 60 * 1000,
  );
  assert.equal(nextDay.stats.streak, 2);
});

test("unscored cards are scheduled without affecting accuracy or study streak", () => {
  const initial = {
    ...createEmptyProgress(),
    stats: { answered: 3, correct: 2, streak: 2, lastStudyDate: "2026-11-26" },
  };
  const updated = recordAnswer(
    initial,
    "ambiguous",
    null,
    "good",
    Date.UTC(2026, 10, 28, 12),
  );
  assert.equal(updated.stats.answered, 3);
  assert.equal(updated.stats.correct, 2);
  assert.equal(updated.stats.streak, 2);
  assert.equal(updated.stats.lastStudyDate, "2026-11-26");
  assert.ok(updated.reviews.ambiguous);
});
