import { analyseConversation, conversationFollowUp } from "./conversation-analysis";
export type MediaEventContext = "Pre-match" | "Post-match" | "New appointment" | "New signing" | "Deadline day" | "Cup final" | "Promotion" | "Relegation" | "Managerial crisis" | "Exclusive interview" | "Television" | "Local radio" | "Financial review" | "Ownership" | "Disciplinary" | "Retirement" | "Emergency";
export type MediaQuestion = { prompt: string; options: string[] };
export function interviewLength(kind: MediaEventContext, subject: string) {
  let hash = 0;
  for (const char of kind + subject) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return 5 + hash % 4;
}
export function contextualAnswerEffects(kind: MediaEventContext, answerIndex: number, questionIndex: number) {
  const effects = [{ sentiment: 2, board: 1, squad: 2, scrutiny: 0 }, { sentiment: 0, board: 1, squad: 0, scrutiny: 1 },
    { sentiment: -1, board: 0, squad: -1, scrutiny: 2 }, { sentiment: 0, board: 0, squad: 0, scrutiny: 1 }];
  const effect = { ...effects[answerIndex] };
  if (kind === "Relegation" || kind === "Managerial crisis" || kind === "Financial review") {
    if (answerIndex === 0) effect.board += 1;
    if (answerIndex === 2) effect.scrutiny += 1;
  }
  if (kind === "New signing" && questionIndex === 1 && answerIndex === 2) effect.squad = 1;
  return effect;
}
export function contextualMediaQuestions(kind: MediaEventContext, subject: string, previous: string[] = []): MediaQuestion[] {
  const topics: Record<MediaEventContext, string[]> = {
    "Pre-match": ["What is the key to today's game?", "How have you prepared the players?", "Where could the match be decided?"],
    "Post-match": ["What decided the match?", "Where did the tactical plan work?", "How will you manage the players before the next fixture?"],
    "New appointment": ["Why did you accept this job?", "What has the board asked you to achieve?", "How will you assess the squad?"],
    "New signing": ["Why did you pursue this player?", "What role will they play?", "How does the deal affect your squad plans?"],
    "Deadline day": ["What business remains possible?", "How do you balance urgency and value?", "What happens if your targets stay at their clubs?"],
    "Cup final": ["What does the occasion mean to the club?", "How will you prepare the squad?", "What tactical challenge concerns you most?"],
    Promotion: ["What made the promotion possible?", "What must change at the next level?", "How will you prepare the squad?"],
    Relegation: ["What went wrong this season?", "What responsibility do you take?", "How will you rebuild?"],
    "Managerial crisis": ["How do you respond to the current pressure?", "What will change immediately?", "What support have you asked from the board?"],
    "Exclusive interview": ["What is your long-term vision?", "How do you judge player development?", "What would make this season a success?"],
    Television: ["What is the key tactical decision?", "Who could influence the match?", "What should supporters watch for?"],
    "Local radio": ["How is the squad feeling?", "What should local supporters expect?", "How are preparations progressing?"],
    "Financial review": ["How do finances affect the sporting plan?", "Which costs need attention?", "How will you protect long-term development?"],
    Ownership: ["What has changed in the club's direction?", "How will you work with the board?", "What can supporters expect?"],
    Disciplinary: ["How do you assess the incident?", "What will you tell the player?", "How will you prepare for any suspension?"],
    Retirement: ["What has this player contributed to the club?", "How will you replace their experience?", "What legacy will they leave for younger players?"],
    Emergency: ["What can you confirm about the situation?", "How are you supporting those affected?", "What happens before the next fixture?"],
  };
  const answers: Record<MediaEventContext, string[]> = {
    "Pre-match": ["We have prepared for their strengths.", "The players understand the plan.", "We need to make good decisions in both boxes."],
    "Post-match": ["Our execution in key moments decided it.", "We need to review the chances we allowed.", "The players deserve credit for their effort."],
    "New appointment": ["The club's direction fits my ambitions.", "I want to build a sustainable first team.", "I will assess the squad before making changes."],
    "New signing": ["The player gives us an option we lacked.", "We have planned their role carefully.", "They must earn their place like everyone else."],
    "Deadline day": ["We will only act on deals that make sense.", "There is a limit to what we should pay.", "We have alternatives if a deal falls through."],
    "Cup final": ["It is a special opportunity for the club.", "We will prepare for their main threats.", "The occasion demands discipline."],
    Promotion: ["The squad earned this through consistency.", "We must raise our standards next season.", "Recruitment must support the step up."],
    Relegation: ["We have fallen short of our responsibility.", "I accept my part in the result.", "We need a clear plan to rebuild."],
    "Managerial crisis": ["The results have increased the pressure.", "I will review the areas where we are failing.", "The board and I must stay in touch."],
    "Exclusive interview": ["I want a club that can improve sustainably.", "Development needs opportunity and good coaching.", "Progress must be measured against our objectives."],
    Television: ["The tactical match-up will be important.", "Our midfield must control the transition.", "Watch how we defend the wide areas."],
    "Local radio": ["The squad is focused on the next match.", "Supporters should expect commitment.", "Preparation has been encouraging."],
    "Financial review": ["Our plans must fit the available budget.", "We will review recurring costs carefully.", "Youth development remains important."],
    Ownership: ["We will clarify the sporting priorities with the board.", "I will continue to focus on football operations.", "Supporters deserve a clear direction."],
    Disciplinary: ["We will review the incident before judging it.", "I will speak privately with the player.", "We must prepare for any suspension."],
    Retirement: ["Their contribution deserves recognition.", "We have to plan for the change.", "The younger players can learn from their example."],
    Emergency: ["We will share verified information when appropriate.", "The welfare of those affected comes first.", "We are working with the relevant staff on a plan."],
  };
  const followUps: Record<MediaEventContext, string[]> = {
    "Pre-match": ["What will you do if the game develops differently?"],
    "Post-match": ["What will you change in training?"], "New appointment": ["How will you communicate progress to supporters?"],
    "New signing": ["How will you help the player settle?"], "Deadline day": ["Which positions remain a priority?"],
    "Cup final": ["How will you manage the pressure?"], Promotion: ["What is your priority in the new division?"],
    Relegation: ["How will you restore confidence?"], "Managerial crisis": ["What evidence should the board judge you on?"],
    "Exclusive interview": ["How do you balance immediate results with development?", "What would cause you to revise your plan?"],
    Television: ["Where might the game turn?"], "Local radio": ["What would you say to the travelling support?"],
    "Financial review": ["How will you measure the impact of those decisions?"], Ownership: ["How will responsibilities be divided?"],
    Disciplinary: ["How will you reinforce discipline?"], Retirement: ["How will the squad honour the contribution?"],
    Emergency: ["When will you be able to provide an update?"],
  };
  const extra = ["What would change your assessment?", "What evidence will you use to judge progress?",
    "How will you explain the next decision to the players?", "What risks are you prepared to take?",
    "What should supporters look for in the next few weeks?"];
  const alternateOpenings: Record<MediaEventContext, string> = {
    "Pre-match": "What are you looking for from your side today?",
    "Post-match": "Which moment had the biggest influence on the result?", "New appointment": "What drew you to this project?",
    "New signing": "What convinced you this was the right signing?", "Deadline day": "How close are you to completing your business?",
    "Cup final": "How important is this final to the club?", Promotion: "When did you believe promotion was possible?",
    Relegation: "Where did the season begin to unravel?", "Managerial crisis": "What is your response to the scrutiny?",
    "Exclusive interview": "What are you trying to build at the club?", Television: "Which match-up could decide the game?",
    "Local radio": "What is the mood around the club?", "Financial review": "How are financial constraints affecting your plans?",
    Ownership: "What does the change of ownership mean for your work?", Disciplinary: "How did you see the incident?",
    Retirement: "How should the club remember this player?", Emergency: "What information can you share with supporters?"
  };
  const opening = [...subject].reduce((n,c) => (n + c.charCodeAt(0)) % 2, 0) ? alternateOpenings[kind] : topics[kind][0];
  return [opening, ...topics[kind].slice(1), ...followUps[kind], ...extra].slice(0, interviewLength(kind, subject)).map((prompt, i) => ({
    prompt: i === 0 ? subject + " — " + prompt : previous[i - 1] ? interviewFollowUp(previous[i - 1], prompt, subject) : prompt,
    options: [
      ...answers[kind],
      "I would prefer to keep the details of those discussions private.",
    ],
  }));
}

/** Follow the most recent answer while keeping the interview subject in view. */
function interviewFollowUp(answer: string, fallback: string, subject: string) {
  const analysis = analyseConversation(answer);
  const reference = answer.trim().replace(/[.!?]+$/, "").slice(0, 90);
  if (analysis.tone === "hostile") return "Your language has attracted attention. Would you like to clarify your comments?";
  if (analysis.tone === "evasive") return "What can you share publicly about the situation?";
  if (analysis.topics.some(t => ["tactics", "recruitment", "finances", "welfare"].includes(t)))
    return `You said “${reference}”. ${conversationFollowUp(answer, fallback)}`;
  if (analysis.tone === "demanding") return `You said “${reference}”. What specific evidence would show those standards are improving?`;
  if (analysis.tone === "supportive") return `You said “${reference}”. How will you translate that support into opportunities for ${subject}?`;
  return `You said “${reference}”. ${fallback}`;
}
