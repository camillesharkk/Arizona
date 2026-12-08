export type DroneSource = {
  id: string;
  title: string;
  url: string;
  reference: string;
  checkedAt: string;
};

export type DroneModule = {
  id: string;
  title: string;
  summary: string;
  lesson: string;
  sourceId: string;
};

const checkedAt = "2026-12-08";

export const droneSources: readonly DroneSource[] = [
  {
    id: "exam",
    title: "Transport Canada Level 1 Complex online exam",
    url: "https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/level-1-complex",
    reference: "Before your exam, About the online Level 1 Complex Exam, and After you pass your online exam. Current web guidance.",
    checkedAt,
  },
  {
    id: "tp-15530",
    title: "Transport Canada knowledge requirements (TP 15530)",
    url: "https://tc.canada.ca/en/aviation/publications/knowledge-requirements-pilots-remotely-piloted-aircraft-systems-level-1-complex-operations-tp-15530",
    reference: "First edition, March 2025. General exam information and knowledge areas 1–8. Web page updated April 1, 2025.",
    checkedAt,
  },
  {
    id: "operations",
    title: "Transport Canada Level 1 Complex operations",
    url: "https://tc.canada.ca/en/aviation/drone-safety/learn-rules-you-fly-your-drone/drone-operation-categories-pilot-certificates/level-1-complex-operations",
    reference: "Lower-risk BVLOS operations, requirements to fly, and pilot certification. Web page updated March 19, 2026.",
    checkedAt,
  },
  {
    id: "cars-901-90",
    title: "Canadian Aviation Regulations § 901.90",
    url: "https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-901.90.html",
    reference: "Part IX, Subpart 1, Division VI. Justice Laws consolidation current to November 12, 2026 at verification.",
    checkedAt,
  },
  {
    id: "rpoc",
    title: "Transport Canada RPAS Operator Certificate (RPOC)",
    url: "https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/apply-rpas-operator-certificate-rpoc",
    reference: "Who can apply and responsibilities of an RPOC holder. Web page updated July 30, 2026.",
    checkedAt,
  },
  {
    id: "standard-921",
    title: "Transport Canada Standard 921",
    url: "https://tc.canada.ca/en/corporate-services/acts-regulations/list-regulations/canadian-aviation-regulations-sor-96-433/standards/standard-921-remotely-piloted-aircraft",
    reference: "§§ 921.07–921.08. Level 1 Complex flight review and TP 15530 training-provider requirements.",
    checkedAt,
  },
  {
    id: "flight-review",
    title: "Transport Canada Flight Reviewer’s Guide (TP 15395)",
    url: "https://tc.canada.ca/en/aviation/publications/flight-reviewer-s-guide-pilots-remotely-piloted-aircraft-systems",
    reference: "Review scheduling and the Level 1 Complex assessment exercises.",
    checkedAt,
  },
  {
    id: "tc-aim",
    title: "Transport Canada Aeronautical Information Manual (TC AIM)",
    url: "https://tc.canada.ca/en/aviation/publications/transport-canada-aeronautical-information-manual-tc-aim-tp-14371",
    reference: "TP 14371, AIM 2026-2 effective October 1, 2026. RPA, COM, MET and MAP chapters.",
    checkedAt,
  },
];

export const droneModules: readonly DroneModule[] = [
  {
    id: "air-law",
    title: "Air law, air traffic rules and procedures",
    summary: "Distinguish exam eligibility, personal certification and operator responsibilities.",
    lesson: "Study three separate decisions. Before taking the Level 1 Complex exam, pass the Advanced Operations exam and complete at least 20 hours of qualifying instruction at a drone flight school. Applying for the pilot certificate also requires being at least 18 and having passed a qualified Level 1 Complex flight review in the 12 months before the application. For Level 1 Complex operations, the pilot flies under a remotely piloted aircraft system (RPAS) operator certificate (RPOC). In a study case, a pilot with a new personal certificate joins a survey company. The company’s RPOC is a separate credential that addresses the operator’s safety processes and responsibilities.",
    sourceId: "operations",
  },
  {
    id: "systems",
    title: "RPA airframes, power plants, propulsion and systems",
    summary: "Identify when two components still share a single point of failure.",
    lesson: "A remotely piloted aircraft (RPA) is the aircraft. The system also includes equipment used to control it. The command and control (C2) link carries the information used to manage the aircraft from the control station. Redundancy matters when a backup can still work after the primary equipment fails. Imagine a primary link and a backup terminal that both run from one power supply at the control station. A power supply failure can disable both paths. The exam concept is to trace what each component depends on before deciding whether a backup is independent.",
    sourceId: "tp-15530",
  },
  {
    id: "human-factors",
    title: "Human factors",
    summary: "Recognize when interruptions and automation can weaken situational awareness.",
    lesson: "Situational awareness means understanding what is happening and anticipating how it may change. Crew resource management (CRM) uses the team’s people, information and equipment to manage workload. In a study case, a crew member answers a question midway through a checklist and then loses their place. Confirming the last completed item and cross-checking the restart point makes the gap visible to the team. Familiar automation can also draw attention away from changes. The fact that the display looks familiar gives the team little evidence about the current state of the aircraft.",
    sourceId: "tp-15530",
  },
  {
    id: "meteorology",
    title: "Meteorology",
    summary: "Connect a weather observation to the limitation it could affect.",
    lesson: "Mechanical turbulence occurs when wind passes around terrain or structures and the airflow becomes disturbed. A stabilized camera can make video look steady while the aircraft is actively correcting for gusts. In a study case, the windward side of a hill feels smooth and the video remains steady on the other side. Those observations leave the strength of the airflow farther downwind unresolved. The study decision is to distinguish the aircraft’s response to the air from the image displayed by the camera.",
    sourceId: "tp-15530",
  },
  {
    id: "navigation",
    title: "Navigation",
    summary: "Use consistent units and altitude references in a chart exercise.",
    lesson: "Above ground level (AGL) describes the height above the terrain immediately below the aircraft. Above sea level (ASL) uses a common sea-level reference. In a simplified chart exercise, the aircraft is at 900 ft ASL and the terrain directly below is 650 ft ASL. Height AGL = 900 ft − 650 ft = 250 ft, with no rounding needed. Over higher ground its AGL height would decrease if its ASL altitude stayed constant. The arithmetic assumes both inputs use the same vertical reference. Confirm the reference before subtracting.",
    sourceId: "tp-15530",
  },
  {
    id: "flight-operations",
    title: "Flight operations",
    summary: "Separate a planned task from the margin set aside for unexpected changes.",
    lesson: "A concept of operations (CONOPS) describes the intended work and the conditions assumed in its plan. A reserve is capacity allocated to contingencies such as changing conditions. Imagine a paper exercise where a field surveying task is extended after a delay and the new plan consumes its entire stated battery reserve. The exercise asks which assumption changed and which margin disappeared. A credible decision uses the plan’s constraints and verified aircraft performance data.",
    sourceId: "tp-15530",
  },
  {
    id: "theory-of-flight",
    title: "Theory of flight",
    summary: "Connect payload position and mass to stability and performance.",
    lesson: "The centre of gravity is the point at which an aircraft’s mass is balanced. Moving the same payload to another mounting point can change that position even though the total weight is unchanged. In a study case, two configurations carry identical cameras but one camera is mounted farther from the aircraft’s original centre of gravity. Check aircraft-specific centre-of-gravity limits for both configurations. The known mass alone gives an incomplete picture of stability.",
    sourceId: "tp-15530",
  },
  {
    id: "radiotelephony",
    title: "Radiotelephony",
    summary: "Identify the purpose and limitations of different crew communications.",
    lesson: "Very high frequency (VHF) aeronautical radio is one form of aviation communication. A crew may also use a separate communication channel to coordinate its own work. In a tabletop scenario, a team proposes text messages for urgent alerts, but a message arrives after the receiver returns to coverage. The delay illustrates why communication choices depend on coverage, timing and how the receiver confirms that the message was understood. Study the authorization and operating requirements for aeronautical VHF in the official references.",
    sourceId: "tp-15530",
  },
];
