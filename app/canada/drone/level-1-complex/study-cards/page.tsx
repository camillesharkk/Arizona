import Link from "next/link";
import { droneSources } from "@/data/canada-drone-content";
import { canadaDroneExam as exam } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Canada Level 1 Complex Sample Study Cards",
  description: "Review the Canadian Level 1 Complex exam pathway and introductory theory with source-linked study cards.",
  path: exam.paths.cards,
});

const cards = [
  ["What must you complete before sitting the Level 1 Complex exam?", "Pass the Advanced Operations online exam and complete at least 20 hours of qualifying ground school.", "exam"],
  ["How many correct answers meet the published 80% pass mark?", "40 out of 50. Multiply 50 by 0.80 to convert the percentage to a question count.", "exam"],
  ["Can the theory exam alone qualify you for a personal Level 1 Complex certificate?", "The application also requires the minimum age, appropriate instruction and exams, and a qualifying flight review within the preceding 12 months.", "cars-901-90"],
  ["What is the difference between a personal pilot certificate and an RPOC?", "The pilot certificate applies to the individual. A Remotely Piloted Aircraft Systems Operator Certificate applies to the operator under which Level 1 Complex flying is conducted.", "operations"],
  ["Which document defines the eight knowledge areas?", "Transport Canada’s TP 15530 sets out the Level 1 Complex ground training and examination knowledge requirements.", "tp-15530"],
  ["What do RPA and RPAS refer to?", "A Remotely Piloted Aircraft is the aircraft. A Remotely Piloted Aircraft System includes the aircraft and the associated system elements needed to operate it.", "tp-15530"],
] as const;

export default function SampleCards() {
  return <main className="wrap hero">
    <h1>Sample study cards</h1>
    <p className="lede">Recall the answer before opening each card. Then use its official source to check the wording.</p>
    <div className="grid grid-2">
      {cards.map(([question, answer, sourceId]) => {
        const source = droneSources.find(item => item.id === sourceId);
        return <details className="card" key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
          {source && <a href={source.url}>{source.title}</a>}
        </details>;
      })}
    </div>
    <p><Link className="btn btn-primary" href={exam.paths.practice}>Try 10 free questions</Link></p>
  </main>;
}
