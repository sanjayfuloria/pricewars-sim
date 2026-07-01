import { useEffect, useMemo, useState } from "react";
import {
  watchGameState, watchRound, watchSubmissions, watchTeamAccounts,
  saveGameConfig, startGame, startNextRound, closeRoundIfDue, resetGame,
  createTeamAccount, signOutUser,
} from "./gameEngine.js";
import { DEFAULT_CONFIG } from "./sim.js";
import {
  Logo, Field, TextInput, NumberField, PrimaryButton, GhostButton, EventBanner,
  ResultsTable, Countdown, colorFor, buildLeaderboardFromRounds,
} from "./ui.jsx";
import { fmtMoney } from "./sim.js";

const DEFAULT_CONFIG_WITH_TIMER = { ...DEFAULT_CONFIG, roundDurationSec: 300 };

function SetupPanel({ config, setConfig, onSave, onCreateTeam, teamAccounts }) {
  const updateTeam = (i, name) => {
    const next = [...config.teamNames]; next[i] = name;
    setConfig({ ...config, teamNames: next });
  };
  const addTeam = () => { if (config.teamNames.length < 6) setConfig({ ...config, teamNames: [...config.teamNames, `Team ${config.teamNames.length + 1}`] }); };
  const removeTeam = (i) => { if (config.teamNames.length > 2) setConfig({ ...config, teamNames: config.teamNames.filter((_, idx) => idx !== i) }); };

  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newName, setNewName] = useState("");
  const [newTeam, setNewTeam] = useState(config.teamNames[0]);
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState("");

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateErr(""); setCreating(true);
    try {
      await onCreateTeam(newEmail.trim(), newPassword, newTeam, newName.trim());
      setNewEmail(""); setNewPassword(""); setNewName("");
    } catch (err) {
      setCreateErr(err.message || "Could not create account.");
    } finally { setCreating(false); }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 reveal">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-3">Admin - Game setup</p>
      <h1 className="font-display text-4xl text-paper mb-10">Configure the market</h1>
      <div className="grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="font-display text-lg text-paper mb-4">Teams</h2>
          <div className="space-y-2.5 mb-3">
            {config.teamNames.map((name, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorFor(i) }} />
                <TextInput value={name} onChange={(e) => updateTeam(i, e.target.value)} />
                {config.teamNames.length > 2 && (
                  <button onClick={() => removeTeam(i)} className="text-paper/30 hover:text-crimson px-1.5 focus-ring rounded">x</button>
                )}
              </div>
            ))}
          </div>
          {config.teamNames.length < 6 && (
            <button onClick={addTeam} className="text-sm text-amber hover:text-paper transition-colors focus-ring rounded px-1">+ Add team</button>
          )}
          <h2 className="font-display text-lg text-paper mt-10 mb-4">Round timing</h2>
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Number of rounds" value={config.numRounds} min={3}
              onChange={(v) => setConfig({ ...config, numRounds: Math.max(3, Math.min(12, Math.round(v))) })} />
            <NumberField label="Seconds per round" value={config.roundDurationSec} min={30} step={30}
              onChange={(v) => setConfig({ ...config, roundDurationSec: Math.max(30, Math.round(v)) })} />
          </div>
          <h2 className="font-display text-lg text-paper mt-10 mb-4">Market parameters</h2>
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Unit cost" suffix={config.currency} value={config.unitCost} onChange={(v) => setConfig({ ...config, unitCost: v })} />
            <NumberField label="Fixed cost / round" suffix={config.currency} value={config.fixedCostPerRound} onChange={(v) => setConfig({ ...config, fixedCostPerRound: v })} />
            <NumberField label="Base market demand" suffix="units" value={config.baseMarketDemand} onChange={(v) => setConfig({ ...config, baseMarketDemand: v })} />
            <NumberField label="Reference price" suffix={config.currency} value={config.referencePrice} onChange={(v) => setConfig({ ...config, referencePrice: v })} />
            <NumberField label="Category elasticity" step={0.1} value={config.categoryElasticity} onChange={(v) => setConfig({ ...config, categoryElasticity: v })} />
            <NumberField label="Brand sensitivity" step={0.005} value={config.brandSensitivity} onChange={(v) => setConfig({ ...config, brandSensitivity: v })} />
          </div>
          <PrimaryButton onClick={onSave} className="mt-8">Save configuration</PrimaryButton>
        </div>
        <div>
          <h2 className="font-display text-lg text-paper mb-4">Team logins</h2>
          <p className="text-paper/50 text-sm mb-4 leading-relaxed">
            Create one login per student and hand out the email and password.
          </p>
          <form onSubmit={handleCreate} className="bg-panel2 border border-line rounded-xl p-5 space-y-3 mb-6">
            <Field label="Assign to team">
              <select value={newTeam} onChange={(e) => setNewTeam(e.target.value)}
                className="w-full bg-ink border border-line rounded-lg px-3 py-2.5 text-paper outline-none focus-ring focus:border-amber">
                {config.teamNames.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Student name (optional)"><TextInput value={newName} onChange={(e) => setNewName(e.target.value)} /></Field>
            <Field label="Email"><TextInput type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} /></Field>
            <Field label="Password"><TextInput type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></Field>
            {createErr && <p className="text-crimson text-sm">{createErr}</p>}
            <PrimaryButton type="submit" disabled={creating} className="w-full">
              {creating ? "Creating..." : "Create login"}
            </PrimaryButton>
          </form>
          <h3 className="font-display text-base text-paper mb-3">Created logins ({teamAccounts.length})</h3>
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {teamAccounts.map((acc) => (
              <div key={acc.uid} className="flex items-center justify-between bg-panel2/60 border border-line rounded-lg px-3 py-2 text-sm">
                <span className="text-paper/80">{acc.displayName || acc.email}</span>
                <span className="text-paper/40 font-mono text-xs">{acc.teamId}</span>
              </div>
            ))}
            {teamAccounts.length === 0 && <p className="text-paper/30 text-sm">No team logins created yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function RoundMonitor({ config, gameState, round, submissions, onForceClose, onNextRound }) {
  const submittedTeams = new Set(submissions.map((s) => s.teamId));
  const allSubmitted = config.teamNames.every((t) => submittedTeams.has(t));
  const isLast = gameState.currentRound >= config.numRounds;
  return (
    <div className="max-w-4xl mx-auto px-6 py-12 reveal">
      <div className="flex items-baseline justify-between mb-2">
        <h1 className="font-display text-3xl text-paper">
          Round <span className="text-amber">{gameState.currentRound}</span>
          <span className="text-paper/30 text-xl"> / {config.numRounds}</span>
        </h1>
        {round?.status === "open" && round.roundEndsAt && <Countdown endsAt={round.roundEndsAt} />}
      </div>
      <EventBanner event={round?.event} />
      {round?.status !== "closed" ? (
        <>
          <p className="text-paper/50 text-sm mb-4">{submittedTeams.size} of {config.teamNames.length} teams submitted.</p>
          <div className="grid sm:grid-cols-2 gap-3 mb-8">
            {config.teamNames.map((t, i) => (
              <div key={t} className="flex items-center justify-between bg-panel2 border border-line rounded-lg px-4 py-3">
                <span className="flex items-center gap-2 text-paper">
                  <span className="w-2 h-2 rounded-full" style={{ background: colorFor(i) }} />{t}
                </span>
                <span className={`text-xs font-mono ${submittedTeams.has(t) ? "text-mint" : "text-paper/30"}`}>
                  {submittedTeams.has(t) ? "Submitted" : "Waiting..."}
                </span>
              </div>
            ))}
          </div>
          <GhostButton onClick={onForceClose}>{allSubmitted ? "Close round now" : "Force-close round now"}</GhostButton>
        </>
      ) : (
        <>
          <p className="text-paper/50 text-sm mb-2 font-mono">Total demand: {round.totalDemand?.toLocaleString("en-IN")} units</p>
          <div className="bg-panel2/40 border border-line rounded-xl p-5 mb-8">
            <ResultsTable rows={round.results} currency={config.currency} />
          </div>
          <PrimaryButton onClick={onNextRound}>{isLast ? "Finish game" : "Start next round"}</PrimaryButton>
        </>
      )}
    </div>
  );
}

function FinishedPanel({ config, closedRounds, onReset }) {
  const board = buildLeaderboardFromRounds(closedRounds);
  const exportCsv = () => {
    const header = "Round,Team,Price,MarketSharePct,Units,Revenue,Cost,Profit\n";
    const lines = closedRounds.flatMap((r) => (r.results || []).map((row) =>
      [row.round, row.team, row.price, row.sharePct.toFixed(2), row.units, row.revenue, row.cost, row.profit].join(",")));
    const blob = new Blob([header + lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "pricewars_results.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="max-w-4xl mx-auto px-6 py-12 reveal">
      <h1 className="font-display text-3xl text-paper mb-1">Final leaderboard</h1>
      <p className="text-paper/50 text-sm mb-8">Game complete - {config.numRounds} rounds played.</p>
      <div className="space-y-2 mb-8">
        {board.map((t, i) => (
          <div key={t.team} className="flex items-center gap-4 bg-panel2 border border-line rounded-lg px-4 py-3">
            <span className="font-mono text-paper/40 w-6">{i + 1}</span>
            <span className="font-display text-paper flex-1">{t.team}</span>
            <span className={`font-mono font-semibold w-32 text-right ${t.totalProfit >= 0 ? "text-mint" : "text-crimson"}`}>
              {t.totalProfit >= 0 ? "+" : ""}{fmtMoney(t.totalProfit, config.currency)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex gap-3 flex-wrap">
        <GhostButton onClick={exportCsv}>Export results (CSV)</GhostButton>
        <GhostButton onClick={onReset} className="hover:border-crimson/50 hover:text-crimson">Start a new game</GhostButton>
      </div>
    </div>
  );
}

export default function AdminDashboard({ user }) {
  const [gameState, setGameState] = useState(undefined);
  const [config, setConfig] = useState(DEFAULT_CONFIG_WITH_TIMER);
  const [round, setRound] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [teamAccounts, setTeamAccounts] = useState([]);
  const [closedRounds, setClosedRounds] = useState({});

  useEffect(() => watchGameState((gs) => {
    setGameState(gs || null);
    if (gs?.config) setConfig(gs.config);
  }), []);
  useEffect(() => watchTeamAccounts(setTeamAccounts), []);

  const currentRound = gameState?.currentRound || 0;
  useEffect(() => watchRound(currentRound, (r) => {
    setRound(r);
    if (r?.status === "closed") setClosedRounds((prev) => ({ ...prev, [r.round]: r }));
  }), [currentRound]);
  useEffect(() => watchSubmissions(currentRound, setSubmissions), [currentRound]);

  useEffect(() => {
    if (!gameState || gameState.status !== "active" || !round || round.status !== "open") return;
    const id = setInterval(() => { closeRoundIfDue(config, currentRound, false); }, 2000);
    return () => clearInterval(id);
  }, [gameState, round, config, currentRound]);

  const closedRoundsList = useMemo(() => Object.values(closedRounds).sort((a, b) => a.round - b.round), [closedRounds]);

  if (gameState === undefined) {
    return <div className="min-h-screen bg-ink flex items-center justify-center text-paper/40 font-mono text-sm">Loading...</div>;
  }

  const status = gameState?.status || "setup";
  const effectiveConfig = gameState?.config || config;

  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-line">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-4">
            <span className="text-xs text-paper/40 font-mono hidden sm:inline">{user.email} - admin</span>
            <button onClick={signOutUser} className="text-sm text-paper/60 hover:text-crimson transition-colors focus-ring rounded px-2 py-1">Sign out</button>
          </div>
        </div>
      </header>

      {status === "setup" && (
        <>
          <SetupPanel config={config} setConfig={setConfig}
            onSave={() => saveGameConfig(config)}
            onCreateTeam={(email, pw, team, name) => createTeamAccount(email, pw, team, name)}
            teamAccounts={teamAccounts} />
          <div className="max-w-5xl mx-auto px-6 pb-16">
            <PrimaryButton onClick={() => startGame(config)}>Start simulation for everyone</PrimaryButton>
          </div>
        </>
      )}

      {status === "active" && (
        <RoundMonitor config={effectiveConfig} gameState={gameState} round={round} submissions={submissions}
          onForceClose={() => closeRoundIfDue(effectiveConfig, currentRound, true)}
          onNextRound={() => startNextRound(effectiveConfig, currentRound + 1)} />
      )}

      {status === "finished" && (
        <FinishedPanel config={effectiveConfig} closedRounds={closedRoundsList} onReset={resetGame} />
      )}
    </div>
  );
}
