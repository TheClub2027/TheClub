import assert from "node:assert/strict";
import test from "node:test";
import { advanceCareerDays, createCareer, getCalendarDate, setTrainingDay } from "./game";

test("daily training follows the current phase instructions even within the same style", () => {
  const career = createCareer("Phase training QA", "WPR");
  const date = getCalendarDate(career);
  const schedule = setTrainingDay(career, date, { focus: "Possession", afternoon: "Recovery", load: "Normal" });
  const patient = { ...schedule, tacticalPhasePlan: { onBall: "Patient build-up", transition: "Hold shape", offBall: "Mid block" } as const };
  const direct = { ...schedule, tacticalPhasePlan: { ...patient.tacticalPhasePlan, onBall: "Direct play" as const } };
  const trainedPatient = advanceCareerDays(patient, 1);
  const trainedDirect = advanceCareerDays(direct, 1);
  assert.ok((trainedPatient.tacticalFamiliarity ?? 0) > (trainedDirect.tacticalFamiliarity ?? 0));
  assert.equal(career.trainingSchedule?.[date], undefined);
});
