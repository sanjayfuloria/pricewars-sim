import { useEffect, useMemo, useState } from "react";
import {
  watchGameState, watchRound, watchSubmissions, watchClosedRounds, submitPrice, signOutUser,
} from "./gameEngine.js";
import { fmtMoney } from "./sim.js";
import {
  Logo, EventBanner, ResultsTable, Countdown, colorFor, buildLeaderboardFromRounds,
} from "./ui.jsx";

export default function TeamDashboard({ user, role }) {
  const [gameState, setGameState] = useState(null);
  const [round, setRound] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [closedRounds, setClosedRounds] = useState([]);
  const [priceInput, setPriceInput] = useState("");

  useEffect(() => watchGameState(setGameState), []);
  useEffect(() => watchClosedRounds(setClosedRounds), []);

  const currentRound = gameState?.currentRound || 0;
  useEffect(() => watchRound(currentRound, setRound), [currentRound]);
  useEffect(() => watchSubmissions(currentRound, setSubmissions), [currentRound]);

  const config = gameState?.config;
  const myTeam = role.teamId;
  const mySubmission = submissions.find((s) => s.teamId === myTeam);

  useEffect(() => {
    if (config) setPriceInput(String(mySubmission?.price ?? config.referencePrice));
  }, [config, currentRound]); // eslint-disable-line react-hooks/exhaustive-deps

  const board = useMemo(() => buildLeaderboardFromRounds(closedRounds), [closedRounds]);
  const myStanding = board.findIndex((b) => b.team === myTeam);

  if (!gameState || !config) {
    return (
      <Shell user={user} role={role}>
        <p className="text-paper/40 font-mono text-sm">Waiting for the instructor to start the simulation…</p>
      </Shell>
    );
  }

  if (gameState.status === "setup") {
    return (
      <Shell user={user} role={role}>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber mb-3">You're signed in as</p>
        <h1 className="font-display text-3xl text-paper mb-2">{myTeam}</h1>
        <p className="text-paper/50 text-sm">The instructor is still configuring the market. This page will update automatically once the game starts.</p>
      </Shell>
    );
  }

  if (gameState.status === "finished") {
    return (
      <Shell user={user} role={role}>
        <h1 className="font-display text-3xl text-paper mb-1">Final results</h1>
        <p className="text-paper/50 text-sm mb-8">{config.numRounds} rounds played.</p>
        <Leaderboard board={board} myTeam={myTeam} config={config} />
      </Shell>
    );
  }

  const submitted = !!mySubmission;
  const canEdit = round?.status === "open";

  return (
    <Shell user={user} role={role}>
      <div className="flex items-baseline justify-between mb-2">
        <h1 className="font-display text-3xl text-paper">
          Round <span className="text-amber">{currentRound}</span>
          <span className="text-paper/30 text-xl"> / {config.numRounds}</span>
        </h1>
        {round?.status === "open" && round.roundEndsAt && <Countdown endsAt={round.roundEndsAt} />}
      </div>
      <p className="text-paper/50 text-sm mb-6">
        You're pricing for <span className="text-paper">{myTeam}</span>
        {myStanding >= 0 && <> — currently rank {myStanding + 1} of {board.length} on cumulative profit</>}
      </p>

      <EventBanner event={round?.event} />

      {round?.status !== "closed" ? (
        <div className="bg-panel2 border border-line rounded-xl p-6 max-w-sm mb-8">
          <span className="block text-xs uppercase tracking-wider text-paper/50 mb-2 font-medium">Your price this round</span>
          <div className="flex items-center bg-ink border border-line rounded-lg px-3 py-3 mb-4">
            <span className="text-paper/40 font-mono mr-1">{config.currency}</span>
            <input type="number" min={1} disabled={!canEdit} value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              className="bg-transparent w-full font-mono text-xl text-paper outline-none focus-ring disabled:opacity-50" />
          </div>
          <button
            disabled={!canEdit}
            onClick={() => submitPrice(currentRound, myTeam, user.uid, user.email, parseFloat(priceInput) || 0)}
            className="w-full bg-amber text-ink font-semibold px-6 py-3 rounded-lg hover:brightness-110 active:brightness-95 transition-all focus-ring disabled:opacity-40">
            {submitted ? "Update price" : "Submit price"}
          </button>
          {submitted && <p className="text-mint text-xs font-mono mt-3">✓ Submitted — you can change it until the round closes.</p>}
        </div>
      ) : (
        <>
          <p className="text-paper/50 text-sm mb-2 font-mono">
            Total category demand: {round.totalDemand?.toLocaleString("en-IN")} units
          </p>
          <div className="bg-panel2/40 border border-line rounded-xl p-5 mb-10">
            <ResultsTable rows={round.results} currency={config.currency} />
          </div>
          <p className="text-paper/40 text-sm font-mono">Waiting for the instructor to start the next round…</p>
        </>
      )}

      {closedRounds.length > 0 && (
        <div className="mt-14 border-t border-line pt-10">
          <h2 className="font-display text-xl text-paper mb-4">Standings so far</h2>
          <Leaderboard board={board} myTeam={myTeam} config={config} />
        </div>
      )}
    </Shell>
  );
}

function Leaderboard({ board, myTeam, config }) {
  return (
    <div className="space-y-2">
      {board.map((t, i) => (
        <div key={t.team}
          className={`flex items-center gap-4 border rounded-lg px-4 py-3 ${t.team === myTeam ? "border-amber/50 bg-amber/5" : "border-line bg-panel2"}`}>
          <span className="font-mono text-paper/40 w-6">{i + 1}</span>
          <span className="font-display text-paper flex-1">{t.team}{t.team === myTeam && <span className="text-amber text-xs ml-2">(you)</span>}</span>
          <span className="text-xs text-paper/40 font-mono hidden sm:inline">{t.avgShare.toFixed(1)}% avg share</span>
          <span className={`font-mono font-semibold w-32 text-right ${t.totalProfit >= 0 ? "text-mint" : "text-crimson"}`}>
            {t.totalProfit >= 0 ? "+" : ""}{fmtMoney(t.totalProfit, config.currency)}
          </span>
        </div>
      ))}
    </div>
  );
}

function Shell({ user, role, children }) {
  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-line">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-4">
            <span className="text-xs text-paper/40 font-mono hidden sm:inline">{user.email} · {role.teamId}</span>
            <button onClick={signOutUser} className="text-sm text-paper/60 hover:text-crimson transition-colors focus-ring rounded px-2 py-1">Sign out</button>
          </div>
        </div>
      </header>
      <div className="max-w-4xl mx-auto px-6 py-12 reveal">{children}</div>
    </div>
  );
}
