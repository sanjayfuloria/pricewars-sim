import { fmtMoney } from "./sim.js";

export const TEAM_COLORS = ["#E8A33D", "#4FA37D", "#C4453B", "#7C9CBF", "#B98AD6", "#D9A441"];
export function colorFor(i) { return TEAM_COLORS[((i % TEAM_COLORS.length) + TEAM_COLORS.length) % TEAM_COLORS.length]; }

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="7" fill="#E8A33D" />
        <path d="M5 22 L12 13 L17 18 L27 7" stroke="#0B1220" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-display font-semibold text-xl text-paper tracking-tight">PriceWars</span>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-paper/50 mb-1.5 font-medium">{label}</span>
      {children}
    </label>
  );
}

export function TextInput(props) {
  return (
    <input {...props}
      className={`w-full bg-panel2 border border-line rounded-lg px-3 py-2.5 text-paper outline-none focus-ring focus:border-amber transition-colors ${props.className || ""}`} />
  );
}

export function NumberField({ label, value, onChange, suffix, step = 1, min }) {
  return (
    <Field label={label}>
      <div className="flex items-center bg-panel2 border border-line rounded-lg px-3 py-2.5 focus-within:border-amber transition-colors">
        <input type="number" className="bg-transparent w-full font-mono text-paper outline-none focus-ring"
          value={value} step={step} min={min} onChange={(e) => onChange(parseFloat(e.target.value))} />
        {suffix && <span className="text-paper/40 font-mono text-sm ml-2">{suffix}</span>}
      </div>
    </Field>
  );
}

export function PrimaryButton({ children, ...props }) {
  return (
    <button {...props}
      className={`bg-amber text-ink font-semibold px-6 py-3 rounded-lg hover:brightness-110 active:brightness-95 transition-all focus-ring disabled:opacity-40 disabled:pointer-events-none ${props.className || ""}`}>
      {children}
    </button>
  );
}

export function GhostButton({ children, ...props }) {
  return (
    <button {...props}
      className={`border border-line text-paper px-6 py-3 rounded-lg hover:border-amber/50 transition-colors focus-ring disabled:opacity-30 ${props.className || ""}`}>
      {children}
    </button>
  );
}

export function EventBanner({ event }) {
  if (!event || !event.headline) return null;
  const tone = event.icon === "down" ? "border-crimson/40 bg-crimson/10 text-crimson"
    : event.icon === "up" ? "border-mint/40 bg-mint/10 text-mint"
    : "border-amber/40 bg-amber/10 text-amber";
  return (
    <div className={`border rounded-lg px-4 py-3 font-mono text-sm mb-6 reveal ${tone}`}>
      ▲ MARKET UPDATE — {event.headline}
    </div>
  );
}

export function ResultsTable({ rows, currency }) {
  return (
    <div className="overflow-x-auto reveal">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-paper/40 uppercase text-xs tracking-wider border-b border-line">
            <th className="py-2 pr-4 font-medium">Team</th>
            <th className="py-2 pr-4 font-medium">Price</th>
            <th className="py-2 pr-4 font-medium">Share</th>
            <th className="py-2 pr-4 font-medium">Units</th>
            <th className="py-2 pr-4 font-medium">Revenue</th>
            <th className="py-2 pr-4 font-medium">Profit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team} className="border-b border-line/50">
              <td className="py-2.5 pr-4 text-paper flex items-center gap-2">
                {i === 0 && <span className="text-amber text-xs">●</span>}
                {r.team}
              </td>
              <td className="py-2.5 pr-4 font-mono text-paper/80">{fmtMoney(r.price, currency)}</td>
              <td className="py-2.5 pr-4 font-mono text-paper/80">{r.sharePct.toFixed(1)}%</td>
              <td className="py-2.5 pr-4 font-mono text-paper/80">{r.units.toLocaleString("en-IN")}</td>
              <td className="py-2.5 pr-4 font-mono text-paper/80">{fmtMoney(r.revenue, currency)}</td>
              <td className={`py-2.5 pr-4 font-mono font-medium ${r.profit >= 0 ? "text-mint" : "text-crimson"}`}>
                {r.profit >= 0 ? "+" : ""}{fmtMoney(r.profit, currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function buildLeaderboardFromRounds(closedRounds) {
  const byTeam = {};
  for (const round of closedRounds) {
    for (const r of round.results || []) {
      if (!byTeam[r.team]) byTeam[r.team] = { team: r.team, totalProfit: 0, totalRevenue: 0, shareSum: 0, rounds: 0 };
      byTeam[r.team].totalProfit += r.profit;
      byTeam[r.team].totalRevenue += r.revenue;
      byTeam[r.team].shareSum += r.sharePct;
      byTeam[r.team].rounds += 1;
    }
  }
  return Object.values(byTeam)
    .map((t) => ({ ...t, avgShare: t.rounds ? t.shareSum / t.rounds : 0 }))
    .sort((a, b) => b.totalProfit - a.totalProfit);
}

export function Countdown({ endsAt }) {
  const remaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const low = remaining <= 30;
  return (
    <span className={`font-mono text-lg ${low ? "text-crimson" : "text-amber"}`}>
      {m}:{String(s).padStart(2, "0")}
    </span>
  );
}
