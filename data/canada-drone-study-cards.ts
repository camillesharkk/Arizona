export type CanadaStudyCard = {
  id: string;
  moduleId: string;
  question: string;
  answer: string;
  sourceId: string;
  reference: string;
};

export const canadaStudyCards: readonly CanadaStudyCard[] = [
  {
    id: "exam-prerequisites",
    moduleId: "air-law",
    question: "What must you complete before sitting the Level 1 Complex exam?",
    answer: "Pass the Advanced Operations online exam and complete at least 20 hours of qualifying ground school.",
    sourceId: "exam",
    reference: "Before your exam",
  },
  {
    id: "exam-pass-mark",
    moduleId: "air-law",
    question: "How many correct answers meet the published 80% pass mark?",
    answer: "40 out of 50. Multiply 50 by 0.80 to convert the percentage to a question count.",
    sourceId: "exam",
    reference: "About the online Level 1 Complex Exam",
  },
  {
    id: "pilot-certificate-application",
    moduleId: "air-law",
    question: "Can the theory exam alone qualify you for a personal Level 1 Complex certificate?",
    answer: "The application also requires the minimum age, appropriate instruction and exams, and a qualifying flight review within the preceding 12 months.",
    sourceId: "cars-901-90",
    reference: "Section 901.90(a)–(e)",
  },
  {
    id: "pilot-certificate-vs-rpoc",
    moduleId: "air-law",
    question: "What is the difference between a personal pilot certificate and an RPOC?",
    answer: "The pilot certificate applies to the individual. A Remotely Piloted Aircraft Systems Operator Certificate applies to the operator under which Level 1 Complex flying is conducted.",
    sourceId: "operations",
    reference: "Requirements to fly",
  },
  {
    id: "knowledge-requirements",
    moduleId: "air-law",
    question: "Which document defines the eight knowledge areas?",
    answer: "Transport Canada’s TP 15530 sets out the Level 1 Complex ground training and examination knowledge requirements.",
    sourceId: "tp-15530",
    reference: "Preamble and knowledge areas",
  },
  {
    id: "rpa-and-rpas",
    moduleId: "systems",
    question: "What do RPA and RPAS refer to?",
    answer: "A Remotely Piloted Aircraft is the aircraft. A Remotely Piloted Aircraft System includes the aircraft and the associated system elements needed to operate it.",
    sourceId: "tp-15530",
    reference: "Section 1, Canadian Aviation Regulations, Part I, 101 – Interpretation",
  },
  {
    id: "flight-review-window",
    moduleId: "air-law",
    question: "From which date do you count backward to check whether your flight review still qualifies when you apply?",
    answer: "From the date of the pilot certificate application. The successful Level 1 Complex flight review must fall within the 12 months before that date.",
    sourceId: "cars-901-90",
    reference: "Section 901.90(e)",
  },
  {
    id: "shared-failure",
    moduleId: "systems",
    question: "Two communication paths have one common power supply. What dependency appears in the diagram?",
    answer: "The shared power supply is a single point of failure. Losing it can disable both communication paths together.",
    sourceId: "tp-15530",
    reference: "Section 2, Redundancies and critical items",
  },
  {
    id: "interrupted-checklist",
    moduleId: "human-factors",
    question: "In a tabletop exercise, a teammate loses their place after an interruption. What fact should the team recover before continuing the checklist?",
    answer: "Identify the last item confirmed complete. The team can then agree on the next item and see whether any item still needs attention.",
    sourceId: "tp-15530",
    reference: "Section 3, Pilot—equipment/materials relationship",
  },
  {
    id: "steady-video-turbulence",
    moduleId: "meteorology",
    question: "Why can a steady video feed hide the aircraft’s response to mechanical turbulence?",
    answer: "Camera stabilization can smooth the image while the aircraft’s flight controller is correcting for disturbed airflow. The picture shows how the camera is moving relative to its subject.",
    sourceId: "tp-15530",
    reference: "Section 4, Turbulence",
  },
  {
    id: "terrain-and-agl",
    moduleId: "navigation",
    question: "On a chart exercise, the aircraft is 800 ft ASL above terrain at 600 ft ASL. What is its height AGL?",
    answer: "200 ft AGL. Both values use the same sea-level reference, so subtract the terrain elevation from the aircraft’s altitude: 800 − 600 = 200 ft.",
    sourceId: "tp-15530",
    reference: "Section 5, Maps and charts",
  },
  {
    id: "battery-reserve-purpose",
    moduleId: "flight-operations",
    question: "In a planning worksheet, what is the battery reserve budgeted for?",
    answer: "It is capacity set aside for contingencies. When the planned work grows, the worksheet should show whether the planned reserve is still available.",
    sourceId: "tp-15530",
    reference: "Section 6, General",
  },
  {
    id: "payload-position",
    moduleId: "theory-of-flight",
    question: "A design model moves the same camera to a different mount. Which balance quantity can change while total mass stays constant?",
    answer: "The centre of gravity can move because the distribution of mass has changed. Its position relates to aircraft stability.",
    sourceId: "tp-15530",
    reference: "Section 7, Stability",
  },
  {
    id: "message-delivery-delay",
    moduleId: "radiotelephony",
    question: "A crew’s tabletop exercise assumes text messages arrive immediately. One reaches the receiver after they regain coverage. Which assumption failed?",
    answer: "The plan assumed timely delivery. A message that arrives after coverage returns can no longer serve as a timely alert for the event in the exercise.",
    sourceId: "tp-15530",
    reference: "Section 8, Ground crewmember radios and communications",
  },
];
