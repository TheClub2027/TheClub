export const HELP_TOPICS = [
  { title: "Saving and Recovery", keywords: ["save", "backup", "lost", "restore", "cloud"], answer: "Use Save Career to save on this device. Export a backup from the footer or Career Library before clearing browser storage. In Career Library, the recovery button restores the previous automatic backup while keeping the current version separately. Cloud sync requires signing in." },
  { title: "Purchases and Refunds", keywords: ["refund", "cancel", "payment", "purchase", "charged", "billing"], answer: "Open Refunds and Cancellation to review your rights and submit a request. Include the purchase date and payment reference, and never share card details. A request is reviewed by the seller. The assistant cannot issue a refund." },
  { title: "Match and Tactics", keywords: ["match", "tactics", "formation", "substitution", "injury", "kick"], answer: "Open Tactics to choose your formation, starters and substitutes. On matchday use the match controls to change tactics or make substitutions. At half-time review the team shape and team talk before resuming." },
  { title: "Transfers and Contracts", keywords: ["transfer", "contract", "loan", "scout", "bid"], answer: "Open Transfers and select a player’s recruitment action to bid, enquire, scout or offer terms where eligible. Player interest, finances and registration windows affect the outcome. Expiring contracts can also be handled from the Inbox." },
  { title: "Account and Sign-In", keywords: ["login", "sign in", "account", "email", "password"], answer: "Open Cloud Saves and sign in with your email. Check spam for the sign-in link. If access still fails, return to the same browser and request a fresh link. Never share sign-in links or passwords." },
  { title: "Stadium and Facilities", keywords: ["stadium", "stand", "facilities", "build", "ground"], answer: "Open Club Facilities, select a stand in the stadium preview and choose its design. Review the cost and board approval before submitting the plan. Construction depends on the club’s finances and approval." },
] as const;

export function findHelpTopics(question: string) {
  const text = question.toLowerCase();
  return HELP_TOPICS.map(topic => ({ topic, score: topic.keywords.filter(word => text.includes(word)).length }))
    .filter(item => item.score > 0).sort((a, b) => b.score - a.score).map(item => item.topic);
}

export function localHelpAnswer(question: string) {
  const topic = findHelpTopics(question)[0];
  return topic?.answer ?? "I can help with saves, accounts, purchases, refunds, tactics, transfers and facilities. Choose a topic or describe what happened. For unresolved issues, use the support request below.";
}
