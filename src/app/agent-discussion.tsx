"use client";
import { useState } from "react";
import { getPlayerAgent } from "@/lib/player-agents";
import { resolveAgentProposal, type Career } from "@/lib/game";

export default function AgentDiscussion({ career, proposalId, setCareer, onClose }: { career: Career; proposalId: string; setCareer: (career: Career) => void; onClose: () => void }) {
  const proposal = career.agentProposals?.find(p => p.id === proposalId && p.status === "Pending");
  const player = career.players.find(p => p.id === proposal?.playerId);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  if (!proposal || !player) return null;
  const agent = getPlayerAgent(player.id, player.nationality ?? player.country ?? "International");
  const questions = proposal.kind === "Contract review" ? [
    { text: `I'd like to discuss ${player.name}'s contract and expected role. Are you prepared to negotiate?`, options: ["Discuss a renewal", "Review playing time first", "Decline renewal talks"] },
    { text: answers[0] === "Decline renewal talks" ? "Should I tell my client the club has made its decision?" : "What should I tell my client about the next step?", options: answers[0] === "Decline renewal talks" ? ["The club will not proceed", "Review in a few weeks"] : ["Arrange formal talks", "Review in a few weeks", "The club will not proceed"] },
  ] : [
    { text: `${player.name} wants clarity about playing time and the possibility of a move. Where does he stand?`, options: ["He is in my plans", "Open to a loan", "Open to a transfer", "We need to discuss his role"] },
    { text: answers[0] === "Open to a loan" ? "Should I tell my client you are willing to explore a loan?" : answers[0] === "Open to a transfer" ? "Should I tell my client you are open to offers?" : "Can I take that as a commitment, or should we revisit it later?", options: ["Proceed with that approach", "Review in a few weeks", "Decline the request"] },
  ];
  const finish = () => {
    const next = resolveAgentProposal(career, proposalId, answers[0] === "Decline renewal talks" || answers.at(-1) === "Decline the request" || answers.at(-1) === "The club will not proceed" ? "Declined" : "Discussed", answers);
    setCareer(next); onClose();
  };
  return <section className="agent-discussion" aria-label="Agent discussion"><header><div><small>PRIVATE AGENT MEETING</small><h3>{agent.name}</h3><span>Representative for {player.name}</span></div><button type="button" onClick={onClose}>Close</button></header>
    {answers.map((answer, i) => <div className="agent-answer" key={i}><small>YOUR RESPONSE</small><p>{answer}</p></div>)}
    {step < questions.length ? <><blockquote>{questions[step].text}</blockquote><div className="agent-options">{questions[step].options.map(option => <button type="button" key={option} onClick={() => { setAnswers(a => [...a, option]); setStep(s => s + 1); }}>{option}</button>)}</div></> : <button type="button" onClick={finish}>Record discussion</button>}
  </section>;
}
