export const STORAGE_KEY = "fieldnotes-privacy-law-v1";

export function createEmptyProgress() {
  return {
    version: 1,
    customQuestions: [],
    reviews: {},
    stats: { answered: 0, correct: 0, streak: 0, lastStudyDate: null },
  };
}

export function getDueQuestions(questions, reviews, now = Date.now()) {
  return questions.filter((question) => {
    const review = reviews[question.id];
    return review && review.due <= now;
  });
}

export function getNewQuestions(questions, reviews) {
  return questions.filter((question) => !reviews[question.id]);
}

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function rateCard(previous = {}, rating, now = Date.now()) {
  const ratings = ["again", "hard", "good", "easy"];
  if (!ratings.includes(rating)) {
    throw new Error(`Unknown review rating: ${rating}`);
  }

  const ease = Number.isFinite(previous.ease) ? previous.ease : 2.5;
  const interval = Number.isFinite(previous.interval) ? previous.interval : 0;
  const repetitions = Number.isFinite(previous.repetitions)
    ? previous.repetitions
    : 0;
  let nextEase = ease;
  let nextInterval;
  let nextRepetitions;
  let lapses = Number.isFinite(previous.lapses) ? previous.lapses : 0;

  if (rating === "again") {
    nextEase = Math.max(1.3, ease - 0.2);
    nextInterval = 0;
    nextRepetitions = 0;
    lapses += 1;
  } else if (rating === "hard") {
    nextEase = Math.max(1.3, ease - 0.15);
    nextInterval = interval > 0 ? Math.max(1, interval * 1.2) : 1;
    nextRepetitions = repetitions + 1;
  } else if (rating === "easy") {
    nextEase = ease + 0.15;
    nextInterval = interval > 0 ? Math.max(4, interval * ease * 1.3) : 4;
    nextRepetitions = repetitions + 1;
  } else {
    nextInterval = interval === 0 ? 1 : repetitions === 1 ? 3 : interval * ease;
    nextRepetitions = repetitions + 1;
  }

  nextInterval = rating === "again" ? 0 : Math.round(nextInterval * 100) / 100;
  return {
    due: now +
      (rating === "again"
        ? 10 * 60 * 1000
        : nextInterval * 24 * 60 * 60 * 1000),
    interval: nextInterval,
    ease: Math.round(nextEase * 100) / 100,
    repetitions: nextRepetitions,
    lapses,
    lastReviewed: now,
  };
}

export function recordAnswer(
  progress,
  questionId,
  isCorrect,
  rating,
  now = Date.now(),
) {
  const reviews = {
    ...progress.reviews,
    [questionId]: rateCard(progress.reviews[questionId], rating, now),
  };
  const today = new Date(now).toISOString().slice(0, 10);
  const yesterday = new Date(now - 24 * 60 * 60 * 1000).toISOString().slice(
    0,
    10,
  );
  const previousDate = progress.stats.lastStudyDate;
  const scored = isCorrect !== null;
  const streak = !scored
    ? progress.stats.streak
    : previousDate === today
    ? progress.stats.streak
    : previousDate === yesterday
    ? progress.stats.streak + 1
    : 1;

  return {
    ...progress,
    reviews,
    stats: {
      ...progress.stats,
      answered: progress.stats.answered + (isCorrect === null ? 0 : 1),
      correct: progress.stats.correct + (isCorrect === true ? 1 : 0),
      streak,
      lastStudyDate: scored ? today : previousDate,
    },
  };
}

export function fingerprintQuestion(question) {
  return question.question.trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

export function validateQuestion(input) {
  const question = typeof input.question === "string"
    ? input.question.trim()
    : "";
  const options = Array.isArray(input.options)
    ? input.options.map((
      option,
    ) => (typeof option === "string" ? option.trim() : ""))
    : [];
  const answer = Number(input.answer ?? input.correctIndex);
  const unscored = input.unscored === true;
  const errors = [];

  if (!question) errors.push("Question text is required.");
  if (options.length !== 4 || options.some((option) => !option)) {
    errors.push("Provide exactly four non-empty answer choices.");
  }
  if (new Set(options.map((option) => option.toLocaleLowerCase())).size !== 4) {
    errors.push("All four answer choices must be different.");
  }
  if (!unscored && (!Number.isInteger(answer) || answer < 0 || answer > 3)) {
    errors.push("Choose the correct answer (A, B, C, or D).");
  }

  if (errors.length) return { valid: false, errors };
  return {
    valid: true,
    question: {
      id: typeof input.id === "string" && input.id.startsWith("user-")
        ? input.id
        : "",
      question,
      options,
      answer: unscored ? null : answer,
      unscored,
      answerNote: typeof input.answerNote === "string" ? input.answerNote : "",
      explanation: typeof input.explanation === "string"
        ? input.explanation.trim()
        : "",
      topic: typeof input.topic === "string" && input.topic.trim()
        ? input.topic.trim()
        : "My questions",
      source: typeof input.source === "string" ? input.source.trim() : "",
    },
  };
}

export function parseCSV(text) {
  const delimiter = (text.split(/\r?\n/, 1)[0].match(/\t/g) || []).length >
      (text.split(/\r?\n/, 1)[0].match(/,/g) || []).length
    ? "\t"
    : ",";
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"' && quoted && text[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === delimiter && !quoted) {
      row.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error("The CSV file has an unclosed quoted field.");
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (rows.length < 2) {
    throw new Error(
      "The CSV file needs a header row and at least one question.",
    );
  }

  const headers = rows[0].map((header) =>
    header.trim().replace(/^\uFEFF/, "").toLocaleLowerCase()
  );
  return rows.slice(1).map((cells, rowIndex) => {
    const values = Object.fromEntries(
      headers.map((header, index) => [header, cells[index] ?? ""]),
    );
    const answerText = (values.answer ?? "").trim();
    const answerLetter = answerText.toLocaleUpperCase();
    const correctIndex = /^[A-D]$/.test(answerLetter)
      ? answerLetter.charCodeAt(0) - 65
      : Number(answerText);
    return {
      question: values.question,
      options: [values.optiona, values.optionb, values.optionc, values.optiond],
      answer: correctIndex,
      explanation: values.explanation,
      topic: values.topic,
      source: values.source,
      rowNumber: rowIndex + 2,
    };
  });
}

export function parseImport(text, type = "json") {
  let rawQuestions;
  if (type === "csv") {
    rawQuestions = parseCSV(text);
  } else {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("This file is not valid JSON.");
    }
    rawQuestions = Array.isArray(data) ? data : data?.questions;
    if (!Array.isArray(rawQuestions)) {
      throw new Error(
        "JSON must be a question array or an object containing a questions array.",
      );
    }
  }

  const questions = [];
  const errors = [];
  rawQuestions.forEach((item, index) => {
    const rawAnswer = item?.answer;
    const answer =
      typeof rawAnswer === "string" && /^[A-D]$/i.test(rawAnswer.trim())
        ? rawAnswer.trim().toLocaleUpperCase().charCodeAt(0) - 65
        : item?.correctIndex ?? rawAnswer;
    const result = validateQuestion({ ...item, answer });
    if (result.valid) {
      questions.push(result.question);
    } else {
      const location = item?.rowNumber
        ? `row ${item.rowNumber}`
        : `question ${index + 1}`;
      errors.push(`${location}: ${result.errors.join(" ")}`);
    }
  });

  if (errors.length) throw new Error(errors.join("\n"));
  if (!questions.length) {
    throw new Error("No questions were found in this file.");
  }
  return questions;
}

export function addQuestionIds(
  questions,
  makeId = () => `user-${crypto.randomUUID()}`,
) {
  return questions.map((question) => ({
    ...question,
    id: question.id || makeId(),
  }));
}
