# Canada Level 1 Complex introductory theory coverage

Version 1. Source checked 2026-12-08. This inventory covers public introductory lessons and cards in the working tree, and separately accounts for the held questions below. It provides no whole-syllabus or exam-readiness estimate. Public introductory card data is in `data/canada-drone-study-cards.ts`. Existing lesson language and source dates are retained in `data/canada-drone-content.ts`.

## Public lessons and study cards

All eight lessons have links to the corresponding practice topic and study-card filter. Card IDs are stable learning-record keys. The deck contains 14 cards, including the original 6. Source headings below are from the first edition of [Transport Canada TP 15530][syllabus], unless another source is named.

- **Air law, air traffic rules and procedures** (`air-law`) · 6 cards. Exam entry, pass mark, pilot certificate, operator certificate, exam syllabus, and flight-review window. [Transport Canada exam guidance][exam], [CAR 901.90][certificate], [Transport Canada Level 1 Complex operations][operations], TP 15530 preamble and Section 1. Additional coverage needed for the regulations, classifications and procedures listed in Section 1.
- **RPA airframes, power plants, propulsion and systems** (`systems`) · 2 cards. RPA/RPAS and common dependencies. Lesson also introduces the C2 link. TP 15530 §1 definitions and §2 redundancy and data links. Additional coverage needed across system types, sensors and limitations.
- **Human factors** (`human-factors`) · 1 card. Checklist interruption. Lesson also introduces situational awareness and crew resource management. TP 15530 §3 aviation psychology and equipment relationship. Additional coverage needed across physiology, workload and team communication.
- **Meteorology** (`meteorology`) · 1 card. Mechanical turbulence and stabilization masking. TP 15530 §4 turbulence. Additional coverage needed across weather products, atmospheric conditions, hazards and performance effects.
- **Navigation** (`navigation`) · 1 card. Classroom conversion from common sea-level elevations to height AGL. TP 15530 §5 definitions and chart elevations. Additional coverage needed for real chart interpretation, flight planning and wind effects. The card's 800 ft − 600 ft = 200 ft follows from the simplified same-reference model.
- **Flight operations** (`flight-operations`) · 1 card. Battery reserve. The lesson also introduces the CONOPS. TP 15530 §6 flight operations. Additional coverage needed across site surveys, performance, weight and balance, and contingency assessment.
- **Theory of flight** (`theory-of-flight`) · 1 card. Payload location and centre of gravity. TP 15530 §7 stability. Additional coverage needed across lift mechanisms, propeller pitch and operating weight.
- **Radiotelephony** (`radiotelephony`) · 1 card. Delayed crew messages and assumptions about timeliness. TP 15530 §8 ground crew communications. Additional coverage needed for operating rules, terminology and communications in context.

## Held item drafts

Eight original item drafts follow. Version 1 for each. Reviewed against the cited learning-objective scope on 2026-12-08. Independent subject-matter and distractor review pending. Hold all eight outside the public bank, billing features and mocks. The two numerical items (D02 and D05) also need independent arithmetic and language checks.

### D01 · Air law · Qualifying instruction provider

**Prompt.** Four applicants report exactly 20 hours of learning. Which description directly addresses the training-provider requirement in CAR 901.90(c)?

- A. Self-study using the whole published list of topics.
- B. Instruction covering the listed subjects delivered by a provider referred to in section 901.182.
- C. Ground school from any club listed in its municipal directory.
- D. Instruction from a company whose only stated credential is its RPOC.

**Answer and rule.** B. The provision specifies the provider category as well as the instruction and subject coverage.

**Reasoning and option feedback.** A supplies topics and time but no qualifying provider. B addresses provider and subject coverage. C supplies local listing, which does not establish qualifying status. D supplies an operator credential, which does not establish that the instruction meets the provider requirement.

**Official evidence.** [Canadian Aviation Regulations, 901.90(c)][certificate].

### D02 · Systems · Compare delays

**Prompt.** A classroom link simulator sends two signals at the same instant. Signal A arrives after 120 ms and signal B after 420 ms. What difference do these timestamps establish?

- A. Link B can carry 300 more bits per second.
- B. Link A has 3.5 times the throughput of link B.
- C. B's tested message took 300 ms longer to arrive.
- D. B's payload contained 540 more bits.

**Answer and rule.** C. One-way latency measures elapsed time from sending to arrival.

**Reasoning and option feedback.** A states a data rate that these timestamps cannot establish. B turns the ratio of arrival delays into a throughput claim. C subtracts 120 ms from 420 ms. D adds time quantities and mislabels them as bits.

**Official evidence.** [TP 15530][syllabus], §2, data and command and control links. Simulated delays are authored inputs.

### D03 · Human factors · Verify automation mode

**Prompt.** During a non-flying simulator exercise, the screen looks familiar after the system changes modes. A crew member assumes the previous mode is still selected and skips checking it. Which concept best explains the error?

- A. Automation complacency.
- B. Physiological adaptation to ambient temperature.
- C. Communication latency between two radios.
- D. Aeronautical chart validity.

**Answer and rule.** A. Familiar or reliable automation can lead a user to monitor the system less closely.

**Reasoning and option feedback.** A describes the unverified assumption about the system. B concerns physical response to environmental conditions. C concerns message delivery delays. D concerns the currency of reference material.

**Official evidence.** [TP 15530][syllabus], §3, aviation psychology and equipment relationship.

### D04 · Meteorology · Camera evidence

**Prompt.** An instructor shows two identical-looking stabilized clips from a weather simulation. The second run imposed larger short bursts of disturbed airflow. Which additional simulation output directly tests whether the aircraft was reacting more strongly?

- A. The subtitle font size.
- B. The colour profile of the video.
- C. The date listed in the video filename.
- D. The aircraft's logged attitude and controller corrections during each run.

**Answer and rule.** D. Stabilization can mask turbulence in footage while the aircraft responds to changing airflow.

**Reasoning and option feedback.** A, B and C describe presentation or metadata, so each leaves aircraft response unresolved. D records aircraft response and controller effort during the relevant periods.

**Official evidence.** [TP 15530][syllabus], §4, turbulence.

### D05 · Navigation · Convert a map distance to elapsed time

**Prompt.** On a classroom map, a simulated aircraft travels 6 km at a constant ground speed of 24 km/h. How much time passes?

- A. 4 minutes.
- B. 12 minutes.
- C. 15 minutes.
- D. 24 minutes.

**Answer and rule.** C. When speed stays constant, divide distance by ground speed to find travel time.

**Reasoning and option feedback.** A reverses the ratio and then mislabels the result. B would require a ground speed of 30 km/h for the stated distance. C computes 6 ÷ 24 = 0.25 h = 15 min. D repeats the given rate as a time.

**Official evidence.** [TP 15530][syllabus], §5, flight planning and time/distance calculations. Values are authored inputs.

### D06 · Flight operations · Match limits to the configuration

**Prompt.** During a planning exercise, a worksheet contains a wind limit copied from a different aircraft configuration. Which evidence best resolves whether the limit applies to the configuration in this exercise?

- A. The verified manufacturer data for the model and configuration in the exercise.
- B. The certification date of the practice site's author.
- C. A calm-weather video from the previous exercise.
- D. An older worksheet for the configuration the number came from.

**Answer and rule.** A. Interpret the aircraft's performance against manufacturer data for the relevant configuration.

**Reasoning and option feedback.** A matches the limit to the configuration. B gives authorship information. C cannot establish a limit from conditions below it. D confirms only where the copied number came from.

**Official evidence.** [TP 15530][syllabus], §6, performance charts and data.

### D07 · Theory of flight · Interpret a centre-of-gravity diagram

**Prompt.** Two fixed-wing aircraft diagrams show the same total mass. The approved centre-of-gravity range is drawn as a bracket. Which feature distinguishes the diagram that meets the depicted balance limit?

- A. It has the larger aircraft silhouette.
- B. Its calculated centre of gravity falls inside the bracket.
- C. Its payload label is printed farther forward.
- D. Its wing has the longer illustrated span.

**Answer and rule.** B. The location of the calculated centre of gravity matters when assessing the position against the applicable range.

**Reasoning and option feedback.** A depends on drawing size. B directly compares the calculated location against the specified range. C refers to a printed label, which supplies no calculated location. D gives a dimensional cue unrelated to the comparison requested.

**Official evidence.** [TP 15530][syllabus], §7, stability.

### D08 · Radiotelephony · Separate sending from delivery

**Prompt.** In a tabletop communications test, a sender's device reports “sent,” but the exercise records no response from the receiver. What remains unresolved?

- A. Whether both devices use the same screen brightness.
- B. Whether the sender typed the message.
- C. Whether the sender tapped the button.
- D. Whether the receiver got the message in time and understood it.

**Answer and rule.** D. The communication method should be evaluated in the conditions in which the crew relies on it, including how the crew confirms reception.

**Reasoning and option feedback.** A concerns the display settings. B and C concern creation and sending, which the prompt already establishes. D addresses the receiver-side evidence missing from the exercise.

**Official evidence.** [TP 15530][syllabus], §8, ground crewmember radios and communications.

[syllabus]: https://tc.canada.ca/en/aviation/publications/knowledge-requirements-pilots-remotely-piloted-aircraft-systems-level-1-complex-operations-tp-15530
[exam]: https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/level-1-complex
[certificate]: https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-901.90.html
[operations]: https://tc.canada.ca/en/aviation/drone-safety/learn-rules-you-fly-your-drone/drone-operation-categories-pilot-certificates/level-1-complex-operations
