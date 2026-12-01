import type { Question } from "../lib/types.ts";

type Letter = Question["correct_option"];

type ExamDayExercise = {
  id: string;
  status: "reviewed";
  prompt: string;
  options: Record<Letter, { text: string; feedback: string }>;
  answer: Letter;
  rule: string;
  reasoning: string;
  sourceId: "sos_exam";
  sourceSection: string;
  verifiedOn: string;
};

export const azExamDayExercises: readonly ExamDayExercise[] = [
  {
    id: "exam-materials",
    status: "reviewed",
    prompt: "You booked the Arizona notary exam at a testing center. Which reference can you use during the exam?",
    options: {
      A: { text: "Your printed copy of the official manual.", feedback: "The testing center does not allow your own paper copy." },
      B: { text: "The official manual built into the exam.", feedback: "The exam provides this reference on screen." },
      C: { text: "A printed manual if it has no notes or tabs.", feedback: "The restriction also applies to unmarked paper copies." },
      D: { text: "Your printed manual, but only if you switch to remote testing.", feedback: "Remote testing follows the same restriction on paper manuals." },
    },
    answer: "B",
    rule: "The exam includes an on-screen reference manual. Paper copies are prohibited at testing centers and during remote testing.",
    reasoning: "Use the copy supplied by the exam software. The rule on personal paper copies is the same for both testing formats.",
    sourceId: "sos_exam",
    sourceSection: "Notary Exam Notice, footnote 1",
    verifiedOn: "2026-12-01",
  },
  {
    id: "retake-wait",
    status: "reviewed",
    prompt: "You just failed the Arizona notary exam for the third time. When can you schedule another attempt?",
    options: {
      A: { text: "Immediately, if you choose another testing center.", feedback: "Changing centers does not remove the waiting period." },
      B: { text: "After seven days.", feedback: "Seven days is shorter than the required waiting period." },
      C: { text: "After 30 days.", feedback: "The state requires a 30-day wait before rescheduling after the third failure." },
      D: { text: "Only after submitting a new commission application.", feedback: "The retake notice specifies a waiting period before rescheduling." },
    },
    answer: "C",
    rule: "After your third unsuccessful attempt, you must wait 30 days before rescheduling.",
    reasoning: "Your result triggers the 30-day waiting period. A different testing center does not change when you can reschedule.",
    sourceId: "sos_exam",
    sourceSection: "Notary Exam Notice, retake policy",
    verifiedOn: "2026-12-01",
  },
];
