import test from 'node:test';
import assert from 'node:assert/strict';
import { GERMAN_ALPHABET_WORDS } from '../data/germanAlphabetWords';
import {
  buildAlphabetQuestionBank,
  selectRandomizedQuizQuestions,
} from './alphabetQuizGenerator';

test('Alphabet A matches exact 10 beginner words and A-G words strictly start with their letter', () => {
  const expectedA = [
    'Apfel',
    'Auto',
    'Abend',
    'Arbeit',
    'Arzt',
    'Auge',
    'Arm',
    'Angst',
    'Antwort',
    'Anfang',
  ];
  assert.deepEqual(
    GERMAN_ALPHABET_WORDS.A.map((w) => w.word),
    expectedA,
  );
  assert.equal(GERMAN_ALPHABET_WORDS.A[0].exampleSentence.german, 'Ich esse einen Apfel.');
  assert.equal(GERMAN_ALPHABET_WORDS.A[0].exampleSentence.tamil, 'நான் ஒரு ஆப்பிள் சாப்பிடுகிறேன்.');

  for (const letter of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) {
    const words = GERMAN_ALPHABET_WORDS[letter];
    assert.equal(words.length, 10, `Letter ${letter} must have 10 words`);
    for (const entry of words) {
      assert.ok(
        entry.word.toUpperCase().startsWith(letter),
        `Word "${entry.word}" must start with "${letter}"`,
      );
    }
  }
});

test('Question bank generates 60 questions per letter across all 6 types strictly from taught words and avoids consecutive repeats', () => {
  for (const letter of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) {
    const words = GERMAN_ALPHABET_WORDS[letter];
    const bank = buildAlphabetQuestionBank(letter, words);
    assert.equal(bank.length, 60, `Letter ${letter} bank must contain 60 questions`);

    const types = new Set(bank.map((q) => q.type));
    assert.deepEqual(
      types,
      new Set([
        'word_to_tamil',
        'tamil_to_word',
        'multiple_choice',
        'fill_blank',
        'sentence_translation',
        'match_meaning',
      ]),
    );

    const fillBlanks = bank.filter((q) => q.type === 'fill_blank');
    for (const q of fillBlanks) {
      assert.ok(
        q.prompt.includes('_____'),
        `fill_blank question "${q.id}" must contain _____ placeholder`,
      );
    }

    const taughtWordSet = new Set(words.map((w) => w.word));
    for (const q of bank) {
      assert.equal(q.options?.length, 4);
      assert.ok(q.options?.includes(q.correctAnswer));
      if (q.type === 'tamil_to_word' || q.type === 'multiple_choice' || q.type === 'fill_blank') {
        assert.ok(
          taughtWordSet.has(q.correctAnswer),
          `Correct answer "${q.correctAnswer}" must belong strictly to letter ${letter}`,
        );
      }
    }

    // Consecutive attempts avoid repeating the previous 20 question IDs
    const attempt1 = selectRandomizedQuizQuestions(bank, 20, []);
    assert.equal(attempt1.length, 20);
    const prevIds = attempt1.map((q) => q.id);

    const attempt2 = selectRandomizedQuizQuestions(bank, 20, prevIds);
    assert.equal(attempt2.length, 20);
    const attempt2Ids = attempt2.map((q) => q.id);
    const overlap = attempt2Ids.filter((id) => prevIds.includes(id));
    assert.equal(overlap.length, 0, `Attempt 2 for ${letter} must avoid repeating Attempt 1 questions`);
  }
});
