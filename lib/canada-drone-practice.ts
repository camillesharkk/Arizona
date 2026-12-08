import "server-only";

export const officialComplexExam = {
  title: "Transport Canada Level 1 Complex exam",
  url: "https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/level-1-complex",
};

const certificate = {
  title: "Canadian Aviation Regulations, section 901.90",
  url: "https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-901.90.html",
};
const partNine = {
  title: "Canadian Aviation Regulations, section 900.01",
  url: "https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-900.01.html",
};

export const practiceSourcesChecked = "2026-12-08";

type PracticeQuestion = {
  id: string;
  topic: string;
  domain: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  rule: string;
  reasoning: string;
  optionFeedback: readonly [string, string, string, string];
  source: { title: string; url: string };
};

const practiceQuestions: readonly PracticeQuestion[] = [
  {
    id: "exam-entry",
    topic: "Exam prerequisites",
    domain: "air-law",
    prompt: "Which two steps does Transport Canada require before writing the Level 1 Complex online exam?",
    options: [
      "Finish the flight review and apply for the certificate.",
      "Pass the Advanced Operations exam and complete at least 20 hours of ground school through a flight school.",
      "Pass the Basic Operations exam and register an aircraft.",
      "Pass the Advanced Operations exam and complete 10 hours of independent study.",
    ],
    correct: 1,
    rule: "The Level 1 Complex online exam has two prerequisites: a pass on the Advanced Operations exam and at least 20 hours of ground school through a flight school.",
    reasoning: "The question asks what comes before the online exam. The later flight review and certificate application belong to the certification process.",
    optionFeedback: [
      "The flight review and application come later in the certification process.",
      "These are the two prerequisites listed on the official exam page.",
      "A Basic exam pass and registration do not meet these prerequisites.",
      "Ten hours of independent study do not meet the 20-hour ground-school requirement.",
    ],
    source: officialComplexExam,
  },
  {
    id: "flight-review",
    topic: "Certification",
    domain: "air-law",
    prompt: "Which date anchors the 12-month window for a successful flight review when applying for a Level 1 Complex pilot certificate?",
    options: [
      "The date the candidate passed the Advanced Operations exam.",
      "The date the candidate finished ground school.",
      "The date the candidate wrote the Level 1 Complex online exam.",
      "The date of the certificate application.",
    ],
    correct: 3,
    rule: "The successful flight review must fall within the 12 months preceding the application date.",
    reasoning: "Count backward from the application date to determine whether the review is within the required period.",
    optionFeedback: [
      "The Advanced exam is a separate qualification.",
      "Ground school is a prerequisite to the Level 1 Complex exam.",
      "Passing the online exam does not start this statutory review window.",
      "Section 901.90(e) measures the window from the application date.",
    ],
    source: certificate,
  },
  {
    id: "control-link",
    topic: "RPAS terminology",
    domain: "systems",
    prompt: "Which part of an RPAS connects the remote aircraft and its control station for managing the flight?",
    options: [
      "The command and control link.",
      "The aircraft registration mark.",
      "The visual observer’s line of sight.",
      "The aircraft’s operating weight.",
    ],
    correct: 0,
    rule: "The command and control link is the communications connection between the aircraft and its control station for flight management.",
    reasoning: "The description identifies a data link by its endpoints and purpose.",
    optionFeedback: [
      "This is the data connection the question describes.",
      "A registration mark identifies the aircraft.",
      "Line of sight concerns the ability to see the aircraft.",
      "Operating weight measures the aircraft’s weight in its operating configuration.",
    ],
    source: {
      title: "Canadian Aviation Regulations, section 101.01",
      url: "https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-101.01.html",
    },
  },
  {
    id: "link-latency",
    topic: "RPAS systems",
    domain: "systems",
    prompt: "In a classroom network diagram, a message arrives 300 milliseconds after it is sent. What does that interval describe?",
    options: [
      "The capacity of the data link.",
      "The size of the message.",
      "The one-way latency of the link.",
      "The number of messages transmitted per second.",
    ],
    correct: 2,
    rule: "Latency is delay. Bandwidth describes how much data a link can carry per unit of time.",
    reasoning: "Milliseconds measure elapsed time between sending and arrival. Only one direction is measured.",
    optionFeedback: [
      "Capacity would be expressed as a data rate, such as bits per second.",
      "Message size is a quantity of data, commonly expressed in bytes.",
      "The elapsed time in one direction is one-way latency.",
      "This describes a message rate, which has units of messages per second.",
    ],
    source: {
      title: "Transport Canada TP 15530, section 2, Data and command and control links",
      url: "https://tc.canada.ca/en/aviation/publications/knowledge-requirements-pilots-remotely-piloted-aircraft-systems-level-1-complex-operations-tp-15530",
    },
  },
  {
    id: "fatigue",
    topic: "Human factors",
    domain: "human-factors",
    prompt: "Which pair of changes is consistent with fatigue during a sustained monitoring exercise?",
    options: [
      "Faster responses and fewer attention lapses.",
      "Slower responses and more difficulty staying attentive.",
      "More accurate recall and better concentration.",
      "Sharper decision-making and steadier fine motor control.",
    ],
    correct: 1,
    rule: "Fatigue can slow reactions and reduce attention during sustained tasks.",
    reasoning: "Both effects in the answer fit the documented performance changes associated with fatigue.",
    optionFeedback: [
      "Fatigue generally degrades reaction time and alertness.",
      "Slower reactions and lapses in attention are both documented effects.",
      "Fatigue can impair both memory and concentration.",
      "Fatigue can impair decision-making and fine motor skills.",
    ],
    source: {
      title: "Transport Canada, Fatigue management in aviation",
      url: "https://tc.canada.ca/en/aviation/commercial-air-services/fatigue-management-aviation",
    },
  },
  {
    id: "observations",
    topic: "Meteorology",
    domain: "meteorology",
    prompt: "In an aviation weather lesson, which product describes conditions observed at an aerodrome at the report time?",
    options: [
      "A METAR.",
      "A TAF.",
      "A graphical area forecast.",
      "A forecast of winds and temperatures aloft.",
    ],
    correct: 0,
    rule: "A METAR is a routine report of observed aerodrome weather. A TAF forecasts weather expected at an aerodrome.",
    reasoning: "The report describes observations recorded at a specified time. The other options are forecast products.",
    optionFeedback: [
      "A routine aerodrome weather observation is published as a METAR.",
      "A TAF describes expected conditions over its validity period.",
      "A graphical area forecast depicts expected conditions across a region.",
      "This product forecasts winds and temperatures at specified heights.",
    ],
    source: {
      title: "Transport Canada AIM 2026-2, Meteorology sections 5, 7, 8 and 9",
      url: "https://tc.canada.ca/sites/default/files/2026-10/aim-2026-2_met_en.pdf#page=43",
    },
  },
  {
    id: "height-reference",
    topic: "Navigation",
    domain: "navigation",
    prompt: "An aviation diagram labels a height “AGL.” What is its vertical reference?",
    options: [
      "Mean sea level.",
      "The standard pressure datum.",
      "The centre of the Earth.",
      "The ground directly beneath the point.",
    ],
    correct: 3,
    rule: "Above ground level (AGL) expresses vertical height relative to the ground beneath a point.",
    reasoning: "Two points at the same elevation can have different heights AGL when the ground below them is at different elevations.",
    optionFeedback: [
      "Above sea level is abbreviated ASL.",
      "A standard pressure reference is used for pressure altitude.",
      "AGL uses the local ground as its reference.",
      "The local terrain is the reference for AGL.",
    ],
    source: {
      title: "Transport Canada, Level 1 Complex operations terminology",
      url: "https://tc.canada.ca/en/aviation/drone-safety/learn-rules-you-fly-your-drone/drone-operation-categories-pilot-certificates/level-1-complex-operations",
    },
  },
  {
    id: "operating-weight",
    topic: "Airframes and systems",
    domain: "systems",
    prompt: "An airline museum exhibit describes a remotely piloted aircraft with an attached inspection camera and safety equipment. What belongs in operating weight for this configuration?",
    options: [
      "The aircraft alone, with both attachments excluded.",
      "The aircraft and camera, with safety equipment excluded.",
      "The aircraft and both attached items.",
      "The aircraft and its separate ground control station, with the camera excluded.",
    ],
    correct: 2,
    rule: "Operating weight includes the aircraft and any payload or safety equipment on board or otherwise attached to it.",
    reasoning: "The inspection camera and safety equipment are both part of the aircraft configuration being described.",
    optionFeedback: [
      "This omits the attached payload and safety equipment.",
      "Attached safety equipment also counts.",
      "Both attached items are included under the definition.",
      "A separate ground station is outside this aircraft’s operating weight.",
    ],
    source: partNine,
  },
  {
    id: "lift-direction",
    topic: "Theory of flight",
    domain: "theory-of-flight",
    prompt: "In the standard four-forces diagram of a fixed-wing aircraft, which force acts at right angles to its direction through the air?",
    options: ["Lift.", "Drag.", "Weight.", "Forward thrust."],
    correct: 0,
    rule: "Aerodynamic lift acts perpendicular to the oncoming airflow in the standard flight model.",
    reasoning: "The question defines the direction relative to airflow. Lift is the aerodynamic force component at right angles to that flow.",
    optionFeedback: [
      "Lift is defined as the component perpendicular to the flow.",
      "Drag acts along the direction of the flow opposing motion.",
      "Weight acts in the direction of gravity, independent of airflow.",
      "Forward thrust comes from propulsion and is shown in the forward direction in this diagram.",
    ],
    source: {
      title: "NASA Glenn Research Center, Four Forces on an Airplane",
      url: "https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/four-forces-on-an-airplane/",
    },
  },
  {
    id: "conops",
    topic: "Flight operations vocabulary",
    domain: "flight-operations",
    prompt: "During a classroom exercise, which term refers to a description of the intended RPAS operation and the environment it is designed for?",
    options: [
      "Aircraft registration record.",
      "Concept of Operations (CONOPS).",
      "Command and control link.",
      "Aerodrome routine weather report.",
    ],
    correct: 1,
    rule: "A CONOPS describes what an operation is intended to do and the context in which it is expected to occur.",
    reasoning: "The description includes the operation’s purpose and environment, both elements identified in Transport Canada’s advisory material.",
    optionFeedback: [
      "A registration record identifies the aircraft.",
      "The intended operation and its environment are elements of a CONOPS.",
      "The link carries data between the aircraft and control station.",
      "The weather report describes observations at an aerodrome.",
    ],
    source: {
      title: "Transport Canada Advisory Circular 922-001, CONOPS",
      url: "https://tc.canada.ca/en/aviation/reference-centre/advisory-circulars/advisory-circular-ac-no-922-001",
    },
  },
];

export type PublicPracticeQuestion = Pick<PracticeQuestion, "id" | "topic" | "prompt" | "options">;

function selectQuestions(domain?: string) {
  return domain === undefined ? practiceQuestions : practiceQuestions.filter((question) => question.domain === domain);
}

export function getPracticeQuestions(domain?: string): PublicPracticeQuestion[] {
  return selectQuestions(domain).map(({ id, topic, prompt, options }) => ({ id, topic, prompt, options }));
}

export function getPracticeTopics() {
  const questionIdsByTopic = new Map<string, string[]>();
  for (const { id, domain } of practiceQuestions) {
    const ids = questionIdsByTopic.get(domain) ?? [];
    ids.push(id);
    questionIdsByTopic.set(domain, ids);
  }
  return questionIdsByTopic;
}

export const practiceTopics = getPracticeTopics();

export function getPracticeFeedback(questionId: string, selected: number, domain?: string) {
  const question = selectQuestions(domain).find(({ id }) => id === questionId);
  if (!question || !Number.isInteger(selected) || selected < 0 || selected >= question.options.length) return null;
  const { id, domain: topic, correct, rule, reasoning, optionFeedback, source } = question;
  return { id, topic, selected, correct, rule, reasoning, optionFeedback, source };
}

export type PracticeFeedback = NonNullable<ReturnType<typeof getPracticeFeedback>>;

export function gradePractice(formData: FormData, domain?: string) {
  const questions = selectQuestions(domain);
  if (questions.length === 0 || practiceQuestions.some(({ id }) => formData.has(id) && !questions.some((question) => question.id === id))) {
    return null;
  }

  const items: PracticeFeedback[] = [];
  let score = 0;
  for (const question of questions) {
    const entries = formData.getAll(question.id);
    const answer = entries[0];
    if (entries.length !== 1 || typeof answer !== "string" || !/^[0-3]$/.test(answer)) return null;
    const feedback = getPracticeFeedback(question.id, Number(answer), domain);
    if (!feedback) return null;
    if (feedback.selected === feedback.correct) score += 1;
    items.push(feedback);
  }

  return { score, items, sourcesChecked: practiceSourcesChecked };
}
