import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged,
} from "firebase/auth";
import {
  doc, setDoc, getDoc, getDocs, onSnapshot, collection, query, where, runTransaction, serverTimestamp,
} from "firebase/firestore";
import { auth, secondaryAuth, db, ADMIN_INVITE_CODE } from "./firebase.js";
import { simulateRound, fillMissingPrices, MARKET_EVENTS } from "./sim.js";

// ---------- Auth ----------

export function watchAuth(cb) {
  return onAuthStateChanged(auth, cb);
}

export function watchRole(uid, cb) {
  if (!uid) { cb(null); return () => {}; }
  return onSnapshot(doc(db, "roles", uid), (snap) => cb(snap.exists() ? snap.data() : null));
}

export async function signInUser(email, password) {
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signOutUser() {
  await signOut(auth);
}

export async function signUpAdmin(email, password, displayName, code) {
  if (code !== ADMIN_INVITE_CODE) {
    throw new Error("That admin invite code isn't correct. Check with whoever set up this simulation.");
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "roles", cred.user.uid), {
    role: "admin", email, displayName, createdAt: serverTimestamp(),
  });
}

// Creates a team member account WITHOUT logging the admin out of their own session,
// by using a second, independent Firebase Auth instance for the create+self-write,
// then signing that instance back out.
export async function createTeamAccount(email, password, teamId, displayName) {
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
  await setDoc(doc(db, "roles", cred.user.uid), {
    role: "team", teamId, email, displayName: displayName || email, createdAt: serverTimestamp(),
  });
  await signOut(secondaryAuth);
}

// ---------- Game state ----------

export function watchGameState(cb) {
  return onSnapshot(doc(db, "game", "state"), (snap) => cb(snap.exists() ? snap.data() : null));
}

export function watchRound(roundNum, cb) {
  if (!roundNum) { cb(null); return () => {}; }
  return onSnapshot(doc(db, "rounds", String(roundNum)), (snap) => cb(snap.exists() ? snap.data() : null));
}

export function watchSubmissions(roundNum, cb) {
  if (!roundNum) { cb([]); return () => {}; }
  const q = query(collection(db, "submissions"), where("round", "==", roundNum));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data())));
}

export async function saveGameConfig(config) {
  await setDoc(doc(db, "game", "state"), {
    status: "setup", config, currentRound: 0, updatedAt: serverTimestamp(),
  }, { merge: true });
}

async function openRound(config, roundNum) {
  const event = MARKET_EVENTS[roundNum] || null;
  await setDoc(doc(db, "rounds", String(roundNum)), {
    round: roundNum,
    status: "open",
    roundEndsAt: Date.now() + config.roundDurationSec * 1000,
    event: event ? { headline: event.headline, icon: event.icon } : null,
    results: null,
    totalDemand: null,
    closedAt: null,
  });
}

export async function startGame(config) {
  await setDoc(doc(db, "game", "state"), {
    status: "active", config, currentRound: 1, updatedAt: serverTimestamp(),
  }, { merge: true });
  await openRound(config, 1);
}

export async function startNextRound(config, nextRoundNum) {
  if (nextRoundNum > config.numRounds) {
    await setDoc(doc(db, "game", "state"), { status: "finished", updatedAt: serverTimestamp() }, { merge: true });
    return;
  }
  await setDoc(doc(db, "game", "state"), { currentRound: nextRoundNum, updatedAt: serverTimestamp() }, { merge: true });
  await openRound(config, nextRoundNum);
}

export async function resetGame() {
  await setDoc(doc(db, "game", "state"), {
    status: "setup", currentRound: 0, updatedAt: serverTimestamp(),
  }, { merge: true });
}

// ---------- Team price submission ----------

export async function submitPrice(roundNum, teamId, uid, email, price) {
  await setDoc(doc(db, "submissions", `${roundNum}_${teamId}`), {
    round: roundNum, teamId, price, uid, email, updatedAt: serverTimestamp(),
  });
}

// ---------- Round closing (timer-driven, transaction-protected) ----------

// Step 1: a guarded transaction flips status open -> closing, so only one of the
// (possibly several) clients racing this function actually proceeds to finalize it.
async function lockRoundForClosing(roundNum, force) {
  const roundRef = doc(db, "rounds", String(roundNum));
  let shouldFinalize = false;
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roundRef);
    if (!snap.exists()) return;
    const data = snap.data();
    if (data.status !== "open") return;
    if (!force && Date.now() < data.roundEndsAt) return;
    tx.update(roundRef, { status: "closing" });
    shouldFinalize = true;
  });
  return shouldFinalize;
}

// Step 2: outside the transaction (Firestore transactions can't run queries),
// fetch submissions and write the final computed results.
async function finalizeRoundClose(config, roundNum) {
  const roundRef = doc(db, "rounds", String(roundNum));
  const subsQuery = query(collection(db, "submissions"), where("round", "==", roundNum));
  const subsSnap = await getDocs(subsQuery);
  const submittedPrices = {};
  subsSnap.forEach((d) => { submittedPrices[d.data().teamId] = d.data().price; });
  const prices = fillMissingPrices(config, submittedPrices);

  const { rows, event, totalDemand } = simulateRound(config, roundNum, prices);
  await setDoc(roundRef, {
    status: "closed",
    results: rows,
    event: event?.headline ? { headline: event.headline, icon: event.icon } : null,
    totalDemand,
    closedAt: Date.now(),
  }, { merge: true });
}

// Safe to call from multiple clients/tabs at once — only one will win the lock and
// actually perform the close; the rest are silent no-ops.
export async function closeRoundIfDue(config, roundNum, force = false) {
  const won = await lockRoundForClosing(roundNum, force).catch(() => false);
  if (!won) return;
  await finalizeRoundClose(config, roundNum);
}

export function watchTeamAccounts(cb) {
  const q = query(collection(db, "roles"), where("role", "==", "team"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))));
}

export function watchClosedRounds(cb) {
  const q = query(collection(db, "rounds"), where("status", "==", "closed"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data())));
}

export { getDoc };
