import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDailyQuizAndFact,
  INITIAL_DAILY_QUIZ_PROGRESS,
  previousUtcDateKey,
  recordDailyQuizAnswer,
} from './dailyQuizFact.ts';

test('getDailyQuizAndFact is deterministic for the same UTC date', () => {
  const a = getDailyQuizAndFact('2026-05-14');
  const b = getDailyQuizAndFact('2026-05-14');
  assert.equal(a.question.id, b.question.id);
  assert.equal(a.fact.id, b.fact.id);
});

test('recordDailyQuizAnswer increments streak on consecutive correct days and stays idempotent same day', () => {
  assert.equal(previousUtcDateKey('2026-05-14'), '2026-05-13');

  const day1 = recordDailyQuizAnswer(INITIAL_DAILY_QUIZ_PROGRESS, '2026-05-13', 1, 1);
  assert.equal(day1.currentStreak, 1);
  assert.equal(day1.bestStreak, 1);
  assert.equal(day1.totalAnswered, 1);

  // Answering again on same date is idempotent
  const day1Dup = recordDailyQuizAnswer(day1, '2026-05-13', 0, 1);
  assert.equal(day1Dup.currentStreak, 1);
  assert.equal(day1Dup.totalAnswered, 1);

  // Next consecutive day correct -> streak 2
  const day2 = recordDailyQuizAnswer(day1, '2026-05-14', 2, 2);
  assert.equal(day2.currentStreak, 2);
  assert.equal(day2.bestStreak, 2);

  // Skipped a day then correct -> streak resets to 1, best stays 2
  const day4 = recordDailyQuizAnswer(day2, '2026-05-16', 0, 0);
  assert.equal(day4.currentStreak, 1);
  assert.equal(day4.bestStreak, 2);

  // Wrong answer resets currentStreak to 0
  const day5 = recordDailyQuizAnswer(day4, '2026-05-17', 0, 3);
  assert.equal(day5.currentStreak, 0);
  assert.equal(day5.bestStreak, 2);
});
