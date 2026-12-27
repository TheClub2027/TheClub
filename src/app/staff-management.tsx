"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { BriefcaseBusiness, Check, Crown, Search, Shield, Users } from "lucide-react";
import { CLUB_PROJECT_BLUEPRINTS, commissionStaffCourse, formatMoney, getClub, getClubBoardCapability, getClubProjectProgress, getClubResponsibilities, getCurrentBoardAgenda, getManagerProfessionalDevelopmentId, getReadableClubLabel, getStaffCourseOptions, getStaffCapacity, requestManagerBoardSupport, hasNewStadiumApproval, negotiateStaffAppointment, proposeClubProject, releaseStaff, requestStaffCourse, resolveBoardAgenda, resolveStaffCareerRequest, setClubResponsibility, STAFF_DEVELOPMENT_COURSES } from "@/lib/game";
import type { Career } from "@/lib/game";
import { getFormerPlayerStaff } from "@/lib/game";
import { getStaffPayrollCapacity } from "@/lib/game";
import type { BoardAgendaChoiceId, ClubProjectKind, ResponsibilityArea } from "@/lib/game";
import { countWorldStaff, searchWorldStaff, STAFF_ROLES, type StaffSort } from "@/lib/world-staff-database";
import { StaffPortrait } from "./player-portrait";
import type { StaffMember, StaffRole } from "@/lib/world-staff-database";
import { assessManagerBoardRequest, renewStaffContract } from "@/lib/game";

type Workspace = "responsibilities" | "projects" | "agenda" | "board" | "football" | "development" | "career" | "directory";
type Props = { career: Career; setCareer: (career: Career) => void; mode: "staff" | "board"; startInDirectory?: boolean };

const STAFF_TABS: readonly [Workspace, string][] = [
  ["football", "Club Staff"], ["responsibilities", "Responsibilities"], ["agenda", "Board Requests"], ["development", "Professional development"], ["career", "Career requests"],
];
const BOARD_TABS: readonly [Workspace, string][] = [["agenda", "Board requests"], ["projects", "Projects"], ["board", "Directors"]];

export default function StaffManagement({ career, setCareer, mode, startInDirectory = false }: Props) {
  const [workspace, setWorkspace] = useState<Workspace>(startInDirectory ? "directory" : mode === "board" ? "agenda" : "football");
  const [developmentStaffId, setDevelopmentStaffId] = useState("");
  const [courseConsentStaffId, setCourseConsentStaffId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<StaffRole | "All roles">("All roles");
  const [positionSearch, setPositionSearch] = useState<StaffRole | null>(null);
  const [replacingSearch, setReplacingSearch] = useState(false);
  const [boardRequestKind, setBoardRequestKind] = useState<"staff" | "transfer" | "stadium">("staff");
  const [boardRequestRole, setBoardRequestRole] = useState<StaffRole>("Scout");
  const [boardRequestAmount, setBoardRequestAmount] = useState("1");
  const [negotiatingStaff, setNegotiatingStaff] = useState<StaffMember | null>(null);
  const [staffWage, setStaffWage] = useState("");
  const [staffYears, setStaffYears] = useState(2);
  const [staffTermsReply, setStaffTermsReply] = useState("");
  const [renewingStaff, setRenewingStaff] = useState<StaffMember | null>(null);
  const [renewalWage, setRenewalWage] = useState("");
  const [renewalYears, setRenewalYears] = useState(2);
  const [renewalNotice, setRenewalNotice] = useState("");
  const [replacePosition, setReplacePosition] = useState(false);
  const [replacementId, setReplacementId] = useState("");
  const [status, setStatus] = useState<"Available" | "At a club" | "All">("All");
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<StaffSort>("ability");
  const [descending, setDescending] = useState(true);
  const [profileStaffId, setProfileStaffId] = useState<string | null>(null);
  const [staffShortlist, setStaffShortlist] = useState<StaffMember[]>([]);
  const toggleStaffShortlist = (person: StaffMember) => setStaffShortlist(current => current.some(item => item.id === person.id) ? current.filter(item => item.id !== person.id) : current.length < 3 ? [...current, person] : current);
  const [projectDuration, setProjectDuration] = useState<3 | 4 | 5>(5);
  const [notice, setNotice] = useState("");
  const deferredQuery = useDeferredValue(query);
  const club = getClub(career);
  const payroll = getStaffPayrollCapacity(club);
  const requestAssessment = assessManagerBoardRequest(club, boardRequestKind, boardRequestKind === "stadium" ? 1 : Number(boardRequestAmount), boardRequestKind === "staff" ? boardRequestRole : undefined);
  const overrides = career.staffChanges ?? {};
  const formerStaff = useMemo(() => getFormerPlayerStaff(career), [career]);
  const worldCounts = useMemo(() => countWorldStaff(overrides), [overrides]);
  const pageSize = 80;
  const results = useMemo(() => searchWorldStaff(deferredQuery, role, status, page * pageSize, pageSize, overrides, formerStaff, sort, descending, career.staffProfiles, career.season), [deferredQuery, role, status, page, overrides, formerStaff, sort, descending, career.staffProfiles, career.season]);
  const clubStaff = club.staff ?? [];
  const staffingRoles = STAFF_ROLES.filter(role => !["First-Team Manager", "Chairperson", "Finance Director", "Supporter Director"].includes(role));
  const roleLabel = (role: StaffRole) => role === "Sporting Director" ? "Director of Football" : role;
  const findCandidates = (role: StaffRole, replacing = false) => {
    setReplacingSearch(replacing); setPositionSearch(role); setProfileStaffId(null); setRole(role); setStatus("All"); setPage(0); setQuery(""); setWorkspace("directory");
  };
  const selectedProfile = results.people.find((person) => person.id === profileStaffId) ?? null;
  const managerCourseId = getManagerProfessionalDevelopmentId(career);
  const managerCourseParticipant: StaffMember = { id: managerCourseId, name: career.manager, role: "First-Team Manager", age: 38, nationality: "English", region: "Manager career", experience: Math.max(1, (career.managerCareerHistory?.length ?? 1) + Math.max(0, career.season - 1)), ability: career.managerReputation, wage: 0, focus: "Management and tactical leadership", professionalQualifications: career.managerQualifications ?? [], clubId: career.clubId, clubName: club.name };
  const selectedDevelopmentId = developmentStaffId || managerCourseId;
  const developmentStaff = selectedDevelopmentId === managerCourseId ? managerCourseParticipant : clubStaff.find((person) => person.id === selectedDevelopmentId) ?? managerCourseParticipant;
  const isManagerDevelopment = developmentStaff.id === managerCourseId;
  const courseOptions = developmentStaff ? getStaffCourseOptions(career, developmentStaff.id) : [];
  const staffCourseHistory = (career.staffCourseApplications ?? []).filter((application) => application.clubId === club.id && (application.staffId === managerCourseId || clubStaff.some((person) => person.id === application.staffId))).sort((first, second) => second.submittedDate.localeCompare(first.submittedDate));
  const staffCareerRequests = (career.staffCareerRequests ?? []).filter((request) => request.clubId === club.id).sort((first, second) => second.date.localeCompare(first.date));
  const board = club.board ?? [];
  const boardCapability = getClubBoardCapability(club);
  const responsibilities = getClubResponsibilities(career);
  const responsibilitySections = [
    { title: "Match day", ids: ["matchPreparation", "friendlyMatches"] as ResponsibilityArea[] },
    { title: "Training & development", ids: ["firstTeamTraining", "trainingCamps", "academyDevelopment"] as ResponsibilityArea[] },
    { title: "Recruitment & contracts", ids: ["scouting", "transfers", "contractRenewals"] as ResponsibilityArea[] },
    { title: "Media, commercial & community", ids: ["mediaHandling", "commercial", "supporters"] as ResponsibilityArea[] },
  ].map((section) => ({ ...section, items: responsibilities.filter((item) => section.ids.includes(item.id)) }));
  const boardAgenda = getCurrentBoardAgenda(career);
  const workspaceTabs = mode === "board" ? BOARD_TABS : STAFF_TABS;
  const appointed = () => {
    if (!negotiatingStaff) return;
    const result = negotiateStaffAppointment(career, negotiatingStaff.id, Number(staffWage), staffYears, replacePosition, replacementId || undefined);
    setStaffTermsReply(result.message);
    if (result.status === "Accepted") {
      setCareer(result.career); setNotice(result.message); setNegotiatingStaff(null);
      if (positionSearch) { setPositionSearch(null); setWorkspace("football"); }
    } else if (result.status === "Countered" && result.demand) setStaffWage(String(result.demand));
  };
  const openStaffTerms = (person: StaffMember) => {
    setNegotiatingStaff(person); setStaffWage(String(person.wage)); setStaffYears(2); setStaffTermsReply("");
    setReplacementId([...clubStaff, ...(club.board ?? [])].find(member => member.role === person.role)?.id ?? "");
    setReplacePosition(positionSearch ? replacingSearch : getStaffCapacity(club, person.role).vacant === 0);
  };
  const release = (staffId: string, name: string) => {
    const next = releaseStaff(career, staffId);
    if (next === career) { setNotice("This appointment is controlled by the board or cannot be released."); return; }
    setCareer(next);
    setNotice(name + " has left the club. The severance payment is in the finance ledger.");
  };
  const delegate = (area: ResponsibilityArea, staffId: string) => {
    const next = setClubResponsibility(career, area, staffId || null);
    if (next === career) return;
    setCareer(next);
    const assignment = responsibilities.find((item) => item.id === area);
    const person = assignment?.options.find((item) => item.id === staffId);
    setNotice(person ? `${person.name} now leads ${assignment?.title.toLowerCase()}.` : `You will handle ${assignment?.title.toLowerCase()} directly.`);
  };
  const presentProject = (kind: ClubProjectKind) => {
    const next = proposeClubProject(career, kind, projectDuration);
    if (next === career) { setNotice("The club already has an active project, or that objective is at its limit."); return; }
    setCareer(next);
    setNotice(getClub(next).project?.status === "Active" ? "The board approved the project. Its milestones will be reviewed at each season end." : "The board voted against the project. Its decision has been recorded.");
  };
  const decideAgenda = (agendaId: string, choiceId: BoardAgendaChoiceId) => {
    const next = resolveBoardAgenda(career, agendaId, choiceId);
    if (next === career) { setNotice("That decision could not be applied. Check the club balance and try again."); return; }
    setCareer(next);
    setNotice("Board decision recorded. Club finances, confidence and the manager file have been updated.");
  };
  const submitCourse = (courseId: string) => {
    if (!developmentStaff) return;
    const hasStaffConsent = isManagerDevelopment || courseConsentStaffId === developmentStaff.id;
    if (!hasStaffConsent) { setNotice("Confirm the staff member has agreed to the course dates and study workload before nominating them."); return; }
    const next = commissionStaffCourse(career, developmentStaff.id, courseId, hasStaffConsent);
    if (next === career) { setNotice("This staff member does not meet the course requirements or the club cannot fund it."); return; }
    setCareer(next);
    setNotice("Course application sent to the board. It will be reviewed in three game days.");
  };
  const recordStaffCourseRequest = (courseId: string) => {
    if (!developmentStaff || isManagerDevelopment) return;
    const next = requestStaffCourse(career, developmentStaff.id, courseId);
    if (next === career) { setNotice("This staff member is already studying, has another open request, or is not eligible for this course yet."); return; }
    setCareer(next);
    setWorkspace("career");
    setNotice(`${developmentStaff.name}’s request is ready for your decision.`);
  };
  const decideStaffRequest = (requestId: string, decision: "Approve" | "Decline" | "Defer") => {
    const next = resolveStaffCareerRequest(career, requestId, decision);
    if (next === career) {
      const request = staffCareerRequests.find((item) => item.id === requestId);
      setNotice(decision === "Approve" && request?.kind === "Course request" ? "This course is no longer eligible or the club cannot meet its funding requirements." : decision === "Approve" ? "The requested wage would exceed the club's available cash or staff budget." : "That request has already been resolved.");
      return;
    }
    setCareer(next);
    const request = staffCareerRequests.find((item) => item.id === requestId);
    const subject = request?.kind === "Promotion" ? "Promotion request" : request?.kind === "Course request" ? "Course request" : "Pay review";
    setNotice(decision === "Approve" ? subject === "Course request" ? "Course request approved for board funding review; no fee is charged until the board approves it." : `${subject} approved. The role and contract are saved.` : decision === "Decline" ? `${subject} declined and the conversation is recorded.` : `${subject} deferred for 90 game days.`);
  };
  const project = club.project;
  const projectMetric = project?.kind === "league" ? `${project.current} / ${project.target} finishes`
    : project?.kind === "academy" ? `Level ${project.current} / ${project.target}`
      : project?.kind === "stadium" ? `${project.current.toLocaleString("en-GB")} / ${project.target.toLocaleString("en-GB")} seats`
        : project ? `${formatMoney(project.current, true)} / ${formatMoney(project.target, true)}` : "";
  const list = (people: typeof clubStaff, governance = false) => <div className="people-card-grid">{people.map((person) => {
    const mentor = clubStaff.find((candidate) => candidate.id === person.mentorStaffId);
    const mentees = clubStaff.filter((candidate) => candidate.mentorStaffId === person.id);
    return <article className="people-person-card" key={person.id}>
    <StaffPortrait className="people-person-avatar" id={person.id} name={person.name} sourcePlayerId={person.formerPlayerId} />
    <div className="people-person-main"><div><strong>{person.name}</strong><span>{person.role}{person.formerPlayerId ? " · Former player" : ""}</span></div><small>{person.nationality} · {person.experience} yrs experience · {person.focus}</small>
      {mentor && <small className="people-mentorship">Learning from {mentor.name} · {person.mentorshipIdea ?? mentor.focus} · {person.mentorshipProgress ?? 0}%</small>}
      {!!mentees.length && <small className="people-mentorship">Mentoring {mentees.map((mentee) => mentee.name).join(", ")}</small>}
    </div>
    <div className="people-person-rating"><strong>{person.ability}</strong><span>ABILITY</span></div>
    <div className="people-person-wage"><strong>{formatMoney(person.wage, true)}</strong><span>PER WEEK</span></div>
    {!governance && <button className="button button-secondary button-small" onClick={() => release(person.id, person.name)} aria-label={"Release " + person.name}>Release</button>}
  </article>})}{!people.length && <p className="people-empty">No appointments in this group.</p>}</div>;
  return <>
    <div className="section-heading"><div><p className="eyebrow">{mode === "board" ? "CLUB GOVERNANCE" : "PEOPLE & CLUB OPERATIONS"}</p><h1>{mode === "board" ? "Board" : startInDirectory ? "Staff Database" : "Club Staff"}</h1><p className="muted section-detail">{mode === "board" ? `Review requests, direct club projects and see who represents ${club.name}.` : startInDirectory ? "Search worldwide staff, compare attributes and appoint available candidates." : `Manage appointments, development and responsibilities at ${club.name}.`}</p></div><span className="people-club-tag"><Shield size={15} /> {club.name}</span></div>
    {mode === "board" ? <div className="people-metrics people-metrics-board"><article><Crown size={17} /><span><strong>{board.length}</strong><small>DIRECTORS</small></span></article><article><BriefcaseBusiness size={17} /><span><strong>{boardAgenda.filter((agenda) => agenda.status === "Open").length}</strong><small>OPEN REQUESTS</small></span></article><article><Shield size={17} /><span><strong>{club.boardTrust}%</strong><small>BOARD TRUST</small></span></article><article><Check size={17} /><span><strong>{boardCapability.rating}<small className="board-capability-denominator"> / 20</small></strong><small>BOARD CAPABILITY</small><small className="board-capability-record">{boardCapability.completedProjects} completed · {boardCapability.missedProjects} missed</small></span></article><article><BriefcaseBusiness size={17} /><span><strong>{club.project?.status === "Active" ? "Active" : "None"}</strong><small>CLUB PROJECT</small></span></article></div> : <div className="people-metrics people-metrics-staff"><article><Users size={17} /><span><strong>{worldCounts.total.toLocaleString("en-GB")}</strong><small>FICTIONAL STAFF DATABASE</small></span></article><article><BriefcaseBusiness size={17} /><span><strong>{worldCounts.atClub.toLocaleString("en-GB")}</strong><small>EMPLOYED WORLDWIDE</small></span></article><article><Search size={17} /><span><strong>{worldCounts.available.toLocaleString("en-GB")}</strong><small>AVAILABLE TO APPROACH</small></span></article></div>}
    {notice && <div className="inline-notice"><Check size={15} />{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
    {!startInDirectory && <nav className="compact-workspace-tabs people-workspace-tabs" aria-label={`${mode === "board" ? "Board" : "Staff"} workspaces`}>{workspaceTabs.map(([id, label]) => <button key={id} type="button" className={workspace === id ? "active" : ""} aria-pressed={workspace === id} onClick={() => setWorkspace(id)}>{label}</button>)}</nav>}
    <div className={`people-workspace-panel people-workspace-${workspace}`}>
    {workspace === "responsibilities" && <>
    <section className="panel people-panel responsibilities-panel"><div className="people-section-heading"><div><p className="eyebrow">DELEGATION & AUTHORITY</p><h2>Club responsibilities</h2></div><span>Staff ability improves their area · extra duties reduce focus</span></div><p className="responsibilities-intro">Assign an operational lead for match day, training, recruitment, contracts, media, commercial work and supporter relations. Additional duties affect staff focus.</p>{responsibilitySections.map((section) => <section className="responsibility-subsection" key={section.title}><div className="responsibility-subsection-heading"><h3>{section.title}</h3><span>{section.items.length} responsibilities</span></div><div className="responsibility-grid">{section.items.map((item) => <article className="responsibility-card" key={item.id}>
      <div className="responsibility-card-heading"><span className="responsibility-mark"><BriefcaseBusiness size={15} /></span><div><h3>{item.title}</h3><p>{item.brief}</p></div><span className="responsibility-rating" aria-label={`Effective ability ${item.effectiveAbility} out of 100`}>{item.effectiveAbility}<small> / 100</small></span></div>
      <label className="responsibility-assignee">LEAD<select value={item.assigned?.id ?? ""} onChange={(event) => delegate(item.id, event.target.value)} aria-label={`Assign ${item.title}`}><option value="">Manager handles this area</option>{item.options.map((person) => <option key={person.id} value={person.id}>{person.name} · {person.role} · {person.ability}</option>)}</select></label>
      <div className="responsibility-outcome"><span>CLUB EFFECT</span><strong>{item.effect}</strong></div>
      {item.assigned && <p className="responsibility-assignee-note">{item.assigned.name} · {item.assigned.role} · {item.assigned.experience} years in football</p>}
    </article>)}</div></section>)}</section>
    </>}
    {workspace === "projects" && <>
    <section className="panel people-panel project-planner"><div className="people-section-heading"><div><p className="eyebrow">BOARDROOM · LONG-TERM DIRECTION</p><h2>Club project planner</h2></div><span>Board-voted milestones · 3 to 5 seasons</span></div><p className="project-planner-intro">Set one measurable priority for the club. Directors vote according to their role, ability and confidence in your leadership; the board reviews progress every season.</p>
      {project && <article className={`club-project-card club-project-${project.status.toLowerCase()}`}>
        <div className="club-project-heading"><div><span className={`club-project-status status-${project.status.toLowerCase()}`}>{project.status}</span><h3>{project.title}</h3></div><strong>{project.status === "Active" ? `${project.seasonsRemaining} season${project.seasonsRemaining === 1 ? "" : "s"} left` : `${project.seasonsReviewed} seasons reviewed`}</strong></div>
        <p>{project.brief}</p><div className="club-project-meter" role="progressbar" aria-label={`${project.title} progress`} aria-valuenow={getClubProjectProgress(project)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${getClubProjectProgress(project)}%` }} /></div>
        <div className="club-project-metric"><span>{project.metricLabel}</span><strong>{projectMetric}</strong><small>{getClubProjectProgress(project)}% of target · seasons {project.startSeason}–{project.startSeason + project.duration - 1}</small></div>
        <div className="club-project-votes"><span>BOARD VOTE</span>{project.votes.map((vote) => <div key={vote.memberId} className={`club-project-vote vote-${vote.vote.toLowerCase()}`}><strong>{vote.name}</strong><small>{vote.role} · {vote.score} support</small><b>{vote.vote}</b></div>)}{!project.votes.length && <small>No board members were available to vote.</small>}</div>
      </article>}
      {!!club.projectHistory?.length && <div className="club-project-history"><span>RECENT PLANS</span>{club.projectHistory.slice(0, 3).map((item) => <div key={item.id}><strong>{item.title}</strong><small>{item.status} · {item.seasonsReviewed} seasons reviewed</small></div>)}</div>}
      <div className="project-planner-options-head"><div><h3>{project?.status === "Active" ? "Current board plan" : "Choose the next club priority"}</h3><span>{project?.status === "Active" ? "An active plan must be reviewed before another is proposed." : "Plans use results and upgrades you make elsewhere in the game."}</span></div><label>HORIZON<select value={projectDuration} disabled={project?.status === "Active"} onChange={(event) => setProjectDuration(Number(event.target.value) as 3 | 4 | 5)} aria-label="Club project duration"><option value={3}>3 seasons</option><option value={4}>4 seasons</option><option value={5}>5 seasons</option></select></label></div>
      <div className="club-project-options">{CLUB_PROJECT_BLUEPRINTS.map((blueprint) => <article className="club-project-option" key={blueprint.id}><div><span className="project-option-kind">{blueprint.id.toUpperCase()}</span><h4>{blueprint.title}</h4><p>{blueprint.brief}</p></div><button type="button" className="button button-secondary button-small" disabled={project?.status === "Active" || (blueprint.id === "academy" && club.academyLevel >= 20)} onClick={() => presentProject(blueprint.id)}>{blueprint.id === "academy" && club.academyLevel >= 20 ? "Academy at level 20" : project?.status === "Active" ? "Plan in progress" : "Present to board"}</button></article>)}</div>
    </section>
    </>}
    {workspace === "agenda" && <>
    <section className="panel people-panel staff-board-request">
      <div className="people-section-heading"><div><p className="eyebrow">MANAGER REQUESTS</p><h2>Request Board Approval</h2></div></div>
      <form onSubmit={event => {
        event.preventDefault();
        const next = requestManagerBoardSupport(career, boardRequestKind, boardRequestKind === "stadium" ? 1 : Number(boardRequestAmount), boardRequestKind === "staff" ? boardRequestRole : undefined);
        if (next === career) { setNotice("This request cannot be submitted again today or is outside the permitted range."); return; }
        setCareer(next);
        setNotice(getClub(next).managerBoardRequests?.[0]?.reason ?? "Request recorded.");
      }}>
        <label>Request Type<select value={boardRequestKind} onChange={event => { setBoardRequestKind(event.target.value as typeof boardRequestKind); setBoardRequestAmount("1"); }}><option value="staff">Additional Staff Places</option><option value="transfer">Increase Transfer Budget</option><option value="stadium">Build New Stadium</option></select></label>
        {boardRequestKind === "staff" && <label>Staff Role<select value={boardRequestRole} onChange={event => setBoardRequestRole(event.target.value as StaffRole)}>{staffingRoles.filter(role => role !== "Sporting Director").map(role => <option key={role} value={role}>{roleLabel(role)}</option>)}</select></label>}
        {boardRequestKind !== "stadium" && <label>{boardRequestKind === "staff" ? "Additional Places" : "Additional Budget (£)"}<input type="number" min={1} max={boardRequestKind === "staff" ? 5 : undefined} step={1} required value={boardRequestAmount} onChange={event => setBoardRequestAmount(event.target.value)} /></label>}
        <button type="submit" className="button button-primary" disabled={boardRequestKind === "stadium" && hasNewStadiumApproval(club)}>Submit Request</button>
      </form>
      <div className="staff-board-assessment" aria-label="Request assessment">
        <strong>Board Assessment</strong>
        {requestAssessment.checks.map(check => <div key={check.label}><span className={check.passed ? "assessment-pass" : "assessment-fail"}>{check.passed ? "Met" : "Not met"}</span><span><b>{check.label}</b><small>{check.detail}</small></span></div>)}
      </div>
      {notice && <p role="status" className="staff-board-notice">{notice}</p>}
      {(club.managerBoardRequests ?? []).map(request => <article className="staff-board-record" key={request.id}><strong>{request.kind === "staff" && request.role ? roleLabel(request.role) + " Places" : request.kind === "transfer" ? "Transfer Budget" : "New Stadium"} · {request.status}</strong><span>{request.date} · {request.reason}</span></article>)}
    </section>
    <section className="panel people-panel board-agenda-panel"><div className="people-section-heading"><div><p className="eyebrow">LIVE CLUB GOVERNANCE</p><h2>Board agenda</h2></div><span>Decisions are saved to this club's history</span></div><p className="project-planner-intro">Meetings are called when club conditions need a response. Directors record their preference, and your choice changes the club's position.</p>
      {boardAgenda.map((agenda) => <article className={`board-agenda-card board-agenda-${agenda.status.toLowerCase()}`} key={agenda.id}>
        <div className="board-agenda-head"><div><span className={`club-project-status status-${agenda.status === "Open" ? "active" : "completed"}`}>{agenda.status}</span><h3>{agenda.title}</h3></div><small>SEASON {agenda.season} · ROUND {agenda.round}</small></div>
        <p className="board-agenda-reason">{agenda.reason}</p><div className="board-agenda-sponsor"><Crown size={14} /><span>Raised by <strong>{agenda.sponsorName}</strong> · {agenda.sponsorRole}</span></div>
        {agenda.status === "Open" ? <div className="board-agenda-choices">{agenda.choices.map((choice) => { const forVotes = choice.votes.filter((vote) => vote.vote === "For").length; const againstVotes = choice.votes.length - forVotes; const requiresCash = (["community-day", "academy-expansion", "coach-investment"] as BoardAgendaChoiceId[]).includes(choice.id); const unaffordable = requiresCash && choice.cost > club.balance; return <article className="board-agenda-choice" key={choice.id}><div><h4>{choice.label}</h4><p>{choice.detail}</p><small>DIRECTOR VOTE · {forVotes} FOR / {againstVotes} AGAINST</small><div className="board-agenda-vote-list">{choice.votes.map((vote) => <span className={vote.vote === "For" ? "agenda-vote-for" : "agenda-vote-against"} key={vote.memberId}>{vote.name.split(" ").at(-1)} · {vote.vote}</span>)}</div></div><button type="button" className="button button-secondary button-small" disabled={unaffordable} onClick={() => decideAgenda(agenda.id, choice.id)}>{unaffordable ? "Insufficient funds" : "Choose response"}</button></article>; })}</div> : <div className="board-agenda-resolution"><Check size={15} /><span><strong>{agenda.choices.find((choice) => choice.id === agenda.selectedChoice)?.label}</strong> — {agenda.resolution}</span></div>}
      </article>)}
      {!boardAgenda.length && <div className="board-agenda-empty"><Crown size={20} /><div><strong>No board meeting is called</strong><span>Results, finances, player confidence and supporter sentiment are currently within the board's working range.</span></div></div>}
    </section>
    </>}
    {workspace === "board" && <section className="panel people-panel people-list-workspace"><div className="people-section-heading"><div><p className="eyebrow">CLUB LEADERSHIP</p><h2>Board members</h2></div><span>{board.length} appointments · board capability {boardCapability.rating}/20 · completed club projects improve the score</span></div>{list(board, true)}</section>}
    {workspace === "football" && <section className="panel people-panel people-list-workspace">
      <div className="people-section-heading"><div><p className="eyebrow">CLUB ORGANISATION</p><h2>Staff Positions</h2></div><span>Allocated places depend on club resources</span></div>
      <p className="staff-payroll-summary">Weekly Staff Payroll · {formatMoney(getStaffPayrollCapacity(club).committed)} of {formatMoney(getStaffPayrollCapacity(club).allowance)} allocated · {formatMoney(getStaffPayrollCapacity(club).remaining)} available</p>
      <div className="staff-position-grid">{staffingRoles.map(role => {
        const people = [...clubStaff, ...board].filter(p => p.role === role);
        const person = people[0];
        const capacity = getStaffCapacity(club, role);
        return <details className="staff-position-card" key={role}>
          <summary className="staff-position-summary">
          {person ? <StaffPortrait className="people-person-avatar" id={person.id} name={person.name} sourcePlayerId={person.formerPlayerId} /> : <span className="responsibility-mark"><BriefcaseBusiness size={15} /></span>}
          <span className="staff-position-info"><strong>{roleLabel(role)}</strong><small>{person?.name ?? "Vacant"}</small></span>
          <b>{capacity.filled}/{capacity.limit}</b><span aria-hidden="true">⌄</span></summary>
          <div className="staff-position-expanded"><small>{capacity.extra ? `Includes ${capacity.extra} board-approved places` : capacity.limit ? "Allocated by club stature" : "No places allocated"}</small>
          <div className="staff-position-members">{people.map(member => <div key={member.id}><span>{member.name} · {member.ability}{member.contractExpirySeason ? ` · Exp. S${member.contractExpirySeason}` : ""}</span><span className="staff-member-actions">{role !== "Sporting Director" && <button type="button" onClick={() => { setRenewingStaff(member); setRenewalWage(String(Math.ceil(member.wage * 1.05))); setRenewalYears(2); setRenewalNotice(""); }}>Renew</button>}<button type="button" onClick={() => release(member.id, member.name)}>Release</button></span></div>)}</div>
          <div className="staff-position-actions">{capacity.vacant > 0 && <button type="button" className="button button-primary button-small" onClick={() => findCandidates(role)}>Fill Position ({capacity.vacant})</button>}
          {capacity.filled > 0 && <button type="button" className="button button-secondary button-small" onClick={() => findCandidates(role, true)}>Find Replacement</button>}
          {role !== "Sporting Director" && <button type="button" className="button button-secondary button-small" onClick={() => { setBoardRequestKind("staff"); setBoardRequestRole(role); setBoardRequestAmount("1"); setNotice(""); setWorkspace("agenda"); }}>Request Places</button>}</div>
          </div>
        </details>;
      })}</div>
      {clubStaff.some(p => !staffingRoles.includes(p.role)) && <div><h3>Other Appointments</h3>{list(clubStaff.filter(p => !staffingRoles.includes(p.role)))}</div>}
    </section>}
    {workspace === "development" && <section className="panel people-panel staff-development-workspace">
      <div className="people-section-heading"><div><p className="eyebrow">STAFF EDUCATION · BOARD FUNDED</p><h2>Professional development</h2></div><span>Courses improve staff ability and club training standards</span></div>
      <div className="staff-development-intro"><p>Submit a course for board approval. Staff nominations need the member's agreement on dates and workload; staff requests first go to the manager. No fee is charged until the board approves.</p><label>DEVELOPMENT PLAN<select value={developmentStaff.id} onChange={(event) => { setDevelopmentStaffId(event.target.value); setCourseConsentStaffId(null); }} aria-label="Select a professional development participant"><option value={managerCourseId}>{career.manager} · Manager · reputation {career.managerReputation}</option>{clubStaff.map((person) => <option key={person.id} value={person.id}>{person.name} · {person.role} · ability {person.ability}</option>)}</select></label></div>
      {developmentStaff ? <>
        {!isManagerDevelopment && <label className="staff-course-consent"><input type="checkbox" checked={courseConsentStaffId === developmentStaff.id} onChange={(event) => setCourseConsentStaffId(event.target.checked ? developmentStaff.id : null)} /><span>{developmentStaff.name} has agreed to the course dates and study workload.</span></label>}
        <div className="staff-development-profile"><StaffPortrait className="people-person-avatar" id={developmentStaff.id} name={developmentStaff.name} sourcePlayerId={developmentStaff.formerPlayerId} /><div><strong>{developmentStaff.name}</strong><span>{isManagerDevelopment ? "Club manager" : developmentStaff.role} · {developmentStaff.experience} years in football · {isManagerDevelopment ? "reputation" : "ability"} {developmentStaff.ability}</span></div><div><b>{developmentStaff.professionalQualifications?.length ?? 0}</b><small>QUALIFICATIONS</small></div><div><b>{formatMoney(club.balance, true)}</b><small>AVAILABLE CLUB CASH</small></div></div>
        <div className="staff-qualification-strip"><span>QUALIFICATIONS EARNED</span>{developmentStaff.professionalQualifications?.length ? developmentStaff.professionalQualifications.map((qualification) => <span className="staff-qualification-chip" key={`${qualification.courseId}-${qualification.completedDate}`}>{qualification.title}<small>{qualification.focus} · {qualification.completedDate}</small></span>) : <span className="staff-qualification-empty">No credentials yet</span>}</div>
        <div className="staff-course-grid">{courseOptions.map((course) => <article className={`staff-course-card${course.eligible ? " staff-course-eligible" : ""}`} key={course.id}>
          <div className="staff-course-card-top"><span>LEVEL {course.level} · {course.durationDays} GAME DAYS</span><strong>{formatMoney(course.feeDue, true)}{course.resit ? " · RESIT" : ""}</strong></div><h3>{course.title}</h3><p>{course.summary}</p><div className="staff-course-outcome"><span>QUALIFICATION</span><strong>{course.qualification} · {course.focus}</strong><small>Assessment difficulty {course.difficulty}/100 · expected ability gain +{course.abilityGain}</small></div><div className="staff-course-actions"><button type="button" className="button button-secondary button-small" disabled={!course.eligible || (!isManagerDevelopment && courseConsentStaffId !== developmentStaff.id)} onClick={() => submitCourse(course.id)}>{course.eligible ? isManagerDevelopment || courseConsentStaffId === developmentStaff.id ? "Manager nomination" : "Confirm consent first" : course.reason}</button>{!isManagerDevelopment && <button type="button" className="button button-primary button-small" disabled={!course.eligible} onClick={() => recordStaffCourseRequest(course.id)}>{course.eligible ? "Record staff request" : "Request unavailable"}</button>}</div>
        </article>)}</div>
        <div className="staff-course-history"><div className="people-section-heading"><div><p className="eyebrow">COURSE RECORD</p><h3>Applications and progress</h3></div><span>{staffCourseHistory.length} recorded</span></div>{staffCourseHistory.slice(0, 8).map((application) => { const course = STAFF_DEVELOPMENT_COURSES.find((item) => item.id === application.courseId); const participantName = application.staffId === managerCourseId ? career.manager : clubStaff.find((person) => person.id === application.staffId)?.name ?? "Former staff member"; return <article key={application.id}><div><strong>{participantName}</strong><span>{course?.title ?? application.courseId}</span></div><b className={`staff-course-status status-${application.status.toLowerCase().replaceAll(" ", "-")}`}>{application.status}</b><small>{application.status === "Awaiting board" ? `Board decision due ${application.decisionDate}` : application.status === "In progress" ? `Assessment due ${application.completionDate}` : application.outcomeReason}</small></article>; })}{!staffCourseHistory.length && <p className="people-empty">No course requests have been made. Choose a course above to begin.</p>}</div>
      </> : <p className="people-empty">No football staff are currently employed at this club.</p>}
    </section>}
    {workspace === "career" && <section className="panel people-panel staff-development-workspace">
      <div className="people-section-heading"><div><p className="eyebrow">RETENTION & STAFF CAREERS</p><h2>Career requests</h2></div><span>{staffCareerRequests.filter((request) => request.status === "Awaiting manager").length} need a decision</span></div>
      <p className="staff-development-intro">Staff may raise a course request, pay review or promotion. Approving a course request sends it to the board for a separate funding decision; no fee is charged until the board approves.</p>
      <div className="staff-course-history">{staffCareerRequests.map((request) => {
        const person = clubStaff.find((member) => member.id === request.staffId);
        const currentWage = person?.wage ?? 0;
        const requestCourse = request.kind === "Course request" ? STAFF_DEVELOPMENT_COURSES.find((course) => course.id === request.courseId) : undefined;
        return <article key={request.id}>
          <div><strong>{person?.name ?? "Former staff member"}</strong><span>{request.kind === "Promotion" ? `${request.currentRole ?? person?.role ?? "Staff"} → ${request.targetRole ?? "Promotion"}` : request.kind === "Course request" ? `${requestCourse?.title ?? "Professional course"} · ${request.date}` : `${request.kind} · ${request.date}`}</span></div>
          <b className={`staff-course-status status-${request.status.toLowerCase().replaceAll(" ", "-")}`}>{request.status}</b>
          <small>{request.reason}{request.kind === "Course request" ? request.response ? ` · ${request.response}` : "" : ` Current ${formatMoney(currentWage, true)}/wk · proposed ${formatMoney(request.requestedWeeklyWage, true)}/wk${request.date ? ` · ${request.date}` : ""}${request.response ? ` · ${request.response}` : ""}`}</small>
          {request.status === "Awaiting manager" && <div className="staff-career-actions"><button type="button" className="button button-primary button-small" onClick={() => decideStaffRequest(request.id, "Approve")}>{request.kind === "Course request" ? "Approve to board" : "Approve"}</button><button type="button" className="button button-secondary button-small" onClick={() => decideStaffRequest(request.id, "Defer")}>Defer 90 days</button><button type="button" className="button button-secondary button-small" onClick={() => decideStaffRequest(request.id, "Decline")}>Decline</button></div>}
        </article>;
      })}{!staffCareerRequests.length && <p className="people-empty">No staff career requests are open. Staff can request a course from Professional development or raise a contract and promotion discussion as their careers progress.</p>}</div>
    </section>}
    {workspace === "directory" && <>
    {positionSearch && <div className="staff-position-search"><button type="button" className="button button-secondary button-small" onClick={() => { setPositionSearch(null); setWorkspace("football"); }}>Back to Staff Positions</button><span>Recruiting for <strong>{roleLabel(positionSearch)}</strong>. Appointing a candidate replaces the current holder if the position is filled.</span></div>}
    <section className="panel people-panel people-database"><div className="people-section-heading"><div><p className="eyebrow">WORLD STAFF DIRECTORY</p><h2>Find your next appointment</h2></div><span>{results.total.toLocaleString("en-GB")} matches</span></div>
      <div className="people-filters"><label className="people-search"><Search size={15} /><input aria-label="Search staff database" placeholder="Name, specialty, nationality or region" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} /></label><label>ROLE<select value={role} onChange={(event) => { setRole(event.target.value as StaffRole | "All roles"); setPage(0); }}><option>All roles</option>{STAFF_ROLES.map((entry) => <option key={entry} value={entry}>{roleLabel(entry)}</option>)}</select></label><label>EMPLOYMENT<select value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(0); }}><option>Available</option><option>At a club</option><option>All</option></select></label></div>
      <div className="staff-shortlist-summary"><strong>Weekly payroll headroom · {formatMoney(payroll.remaining, true)}</strong><span>Available for appointments before replacing existing staff.</span></div>
      {staffShortlist.length > 0 && <section className="staff-shortlist-compare" aria-label="Staff shortlist comparison"><h3>Staff comparison · {staffShortlist.length}/3</h3><div className="staff-shortlist-grid">{staffShortlist.map(person => <article key={person.id}><strong>{person.name}</strong><small>{roleLabel(person.role)} · {person.ability} ability</small><span>Weekly wage {formatMoney(person.wage, true)}</span><span>{person.wage <= payroll.remaining ? "Within current headroom" : "Exceeds current headroom"}</span><span>Coaching {person.attributes?.coaching ?? person.ability} · Scouting {person.attributes?.scouting ?? person.ability}</span><button type="button" className="button button-secondary button-small" onClick={() => toggleStaffShortlist(person)}>Remove</button></article>)}</div></section>}
      <div className="staff-table-scroll"><table className="staff-results-table"><thead><tr>{([["name","Name"],["role","Role"],["age","Age"],["clubName","Club"],["ability","Ability"],["experience","Experience"],["wage","Weekly Wage"],["coaching","Coaching"],["tacticalKnowledge","Tactics"],["scouting","Scouting"],["manManagement","Management"]] as [StaffSort,string][]).map(([key,label]) => <th key={key} scope="col" aria-sort={sort === key ? descending ? "descending" : "ascending" : "none"}><button type="button" onClick={() => { setDescending(sort === key ? !descending : key === "ability" || key === "age" || key === "wage" || key === "experience"); setSort(key); setPage(0); }}>{label} {sort === key ? descending ? "↓" : "↑" : "↕"}</button></th>)}<th scope="col">Nationality</th><th scope="col">Actions</th></tr></thead><tbody>{results.people.map(person => {
const atThisClub = person.clubId === club.id, available = person.clubId === null;
const employer = person.clubId ? getReadableClubLabel(career, person.clubId, person.clubName) : "Free agent";
return <tr key={person.id}><td><button type="button" className="staff-name-link" aria-expanded={profileStaffId === person.id} onClick={() => setProfileStaffId(current => current === person.id ? null : person.id)}><StaffPortrait className="people-person-avatar" id={person.id} name={person.name} /><strong>{person.name}</strong></button></td><td>{roleLabel(person.role)}</td><td>{person.age}</td><td>{employer}</td><td><b>{person.ability}</b></td><td>{person.experience} yrs</td><td>{formatMoney(person.wage, true)}</td>{(["coaching","tacticalKnowledge","scouting","manManagement"] as const).map(key=><td key={key}>{person.attributes?.[key] ?? person.ability}</td>)}<td>{person.nationality}</td><td>{atThisClub ? <span>Your club</span> : <button className="button button-primary button-small" onClick={() => openStaffTerms(person)}>{available ? "Negotiate" : "Approach"}</button>} <button type="button" className="button button-secondary button-small" aria-pressed={staffShortlist.some(item => item.id === person.id)} disabled={staffShortlist.length >= 3 && !staffShortlist.some(item => item.id === person.id)} onClick={() => toggleStaffShortlist(person)}>{staffShortlist.some(item => item.id === person.id) ? "Shortlisted" : "Compare"}</button></td></tr>;
})}</tbody></table></div>{!results.people.length && <div className="people-empty">No staff matched those filters.</div>}
{selectedProfile && <section className="staff-database-profile" aria-label={`${selectedProfile.name} staff profile`}><div className="staff-database-profile-heading"><div><p className="eyebrow">STAFF PROFILE</p><h3>{selectedProfile.name}</h3><span>{roleLabel(selectedProfile.role)} · {selectedProfile.age} · {selectedProfile.nationality} · {selectedProfile.experience} years in football</span></div><strong>{selectedProfile.ability}<small>OVERALL</small></strong></div><p>Focus: {selectedProfile.focus}. Weekly wage expectation: {formatMoney(selectedProfile.wage, true)}.</p><div className="staff-attribute-grid">{([['Coaching', 'coaching'], ['Tactical knowledge', 'tacticalKnowledge'], ['Man management', 'manManagement'], ['Judging ability', 'judgingAbility'], ['Judging potential', 'judgingPotential'], ['Fitness', 'fitness'], ['Physiotherapy', 'physiotherapy'], ['Scouting', 'scouting'], ['Negotiation', 'negotiation'], ['Youth development', 'youthDevelopment']] as const).map(([label, key]) => { const value = selectedProfile.attributes?.[key] ?? selectedProfile.ability; return <div key={key}><span>{label}</span><strong>{value}</strong><i><b style={{ width: `${value}%` }} /></i></div>; })}</div></section>}
      <div className="database-pagination"><span>Showing {results.people.length} of {results.total.toLocaleString("en-GB")}</span><div><button className="button button-secondary button-small" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button><button className="button button-secondary button-small" disabled={(page + 1) * pageSize >= results.total} onClick={() => setPage((current) => current + 1)}>Next staff</button></div></div>
    </section>
    </>}
    </div>
    {renewingStaff && <div className="staff-terms-overlay"><section role="dialog" aria-modal="true" aria-label="Renew staff contract" className="panel staff-terms-dialog">
      <h2>Renew Staff Contract</h2><p>{renewingStaff.name} · {roleLabel(renewingStaff.role)} · Current wage {formatMoney(renewingStaff.wage)}/week</p>
      <label>Weekly Wage (£)<input type="number" min={1} value={renewalWage} onChange={event => setRenewalWage(event.target.value)} /></label>
      <label>Contract Length<select value={renewalYears} onChange={event => setRenewalYears(Number(event.target.value))}>{[1, 2, 3, 4].map(year => <option key={year} value={year}>{year} years</option>)}</select></label>
      <p>Staff expect at least a 5% increase. Renewal costs two weeks of the agreed wage.</p>
      {renewalNotice && <p role="status">{renewalNotice}</p>}
      <div className="staff-position-actions"><button type="button" className="button button-primary" onClick={() => { const next = renewStaffContract(career, renewingStaff.id, Number(renewalWage), renewalYears); if (next === career) { setRenewalNotice("Terms declined. Check the wage increase, payroll allowance and available cash."); return; } setCareer(next); setNotice(`${renewingStaff.name} has renewed their contract.`); setRenewingStaff(null); }}>Agree Renewal</button><button type="button" className="button button-secondary" onClick={() => setRenewingStaff(null)}>Cancel</button></div>
    </section></div>}
    {negotiatingStaff && <div className="staff-terms-overlay"><section role="dialog" aria-modal="true" aria-label="Staff contract negotiation" className="panel staff-terms-dialog">
      <h2>Negotiate Staff Contract</h2><p>{negotiatingStaff.name} · {roleLabel(negotiatingStaff.role)} · Ability {negotiatingStaff.ability}</p>
      <p>{negotiatingStaff.clubId ? "An employed candidate may require compensation and can decline the approach." : "Out of contract. The candidate may counter or decline."}</p>
      {replacePosition && <label>Replace Staff Member<select value={replacementId} onChange={event => setReplacementId(event.target.value)}>{[...clubStaff, ...(club.board ?? [])].filter(member => member.role === negotiatingStaff.role).map(member => <option key={member.id} value={member.id}>{member.name} · Ability {member.ability}</option>)}</select></label>}
      <label>Weekly Wage (£)<input type="number" min="1" value={staffWage} onChange={event => setStaffWage(event.target.value)} /></label>
      <label>Contract Length<select value={staffYears} onChange={event => setStaffYears(Number(event.target.value))}>{[1,2,3,4].map(year => <option key={year} value={year}>{year} year{year > 1 ? "s" : ""}</option>)}</select></label>
      <p>Signing fee: four weeks of agreed wages. Employed staff also require compensation.</p>
      {staffTermsReply && <p role="status">{staffTermsReply}</p>}
      <div className="staff-position-actions"><button type="button" className="button button-primary" onClick={appointed}>Submit Terms</button><button type="button" className="button button-secondary" onClick={() => setNegotiatingStaff(null)}>Cancel</button></div>
    </section></div>}
  </>;
}
