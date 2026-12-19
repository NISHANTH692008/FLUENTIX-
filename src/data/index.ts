import spanishRaw from './spanish.json';
import japaneseRaw from './japanese.json';
import frenchRaw from './french.json';
import germanRaw from './german.json';
import { enrichGermanCourse } from './germanEnrichment';
import { enrichCourseWithAlphabetWords } from './alphabetVocabulary';
import type { LanguageCourse } from '../types/curriculum';

export const COURSES: LanguageCourse[] = [
  enrichCourseWithAlphabetWords(spanishRaw as LanguageCourse),
  enrichCourseWithAlphabetWords(japaneseRaw as LanguageCourse),
  enrichCourseWithAlphabetWords(frenchRaw as LanguageCourse),
  enrichGermanCourse(germanRaw as LanguageCourse),
];

export function getCourseById(id: string): LanguageCourse {
  return COURSES.find((course) => course.id === id) ?? COURSES[0];
}
