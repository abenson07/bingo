"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type SessionState = {
  slug: string;
  status: "OPEN" | "CLOSED";
  players: Array<{
    id: string;
    displayName: string;
    role: "HOST" | "PLAYER";
    joinedAt: string;
  }>;
  calledNumbers: number[];
  updatedAt: string;
};

const ALL_NUMBERS = Array.from({ length: 75 }, (_, idx) => idx + 1);

export default function JoinPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [displayName, setDisplayName] = useState("");
  const [joinedName, setJoinedName] = useState("");
  const [state, setState] = useState<SessionState | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!slug) {
      return;
    }
    const savedName = window.localStorage.getItem(`player-name:${slug}`);
    if (savedName) {
      setJoinedName(savedName);
    }
  }, [slug]);

  useEffect(() => {
    if (!slug) {
      return;
    }

    let mounted = true;

    const load = async () => {
      const response = await fetch(`/api/sessions/${slug}/state`, { cache: "no-store" });
      if (!response.ok) {
        if (mounted) {
          setError("Session not found.");
          setLoading(false);
        }
        return;
      }
      const payload = (await response.json()) as SessionState;
      if (mounted) {
        setState(payload);
        setLoading(false);
      }
    };

    void load();
    const interval = window.setInterval(load, 1500);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, [slug]);

  async function joinSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setJoining(true);

    const response = await fetch(`/api/sessions/${slug}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName }),
    });

    setJoining(false);

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({ error: "Join failed." }))) as {
        error?: string;
      };
      setError(payload.error ?? "Join failed.");
      return;
    }

    window.localStorage.setItem(`player-name:${slug}`, displayName.trim());
    setJoinedName(displayName.trim());
    setDisplayName("");
  }

  if (loading) {
    return (
      <main className="page">
        <p>Loading session...</p>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="page">
        <p>Session not found.</p>
        <Link href="/">Back Home</Link>
      </main>
    );
  }

  const calledSet = new Set(state.calledNumbers);

  return (
    <main className="page">
      <h1>Join Session: {state.slug}</h1>
      <p className="status">
        Status: {state.status} | Calls made: {state.calledNumbers.length}
      </p>

      <section className="card" style={{ marginTop: "1rem" }}>
        {joinedName ? (
          <p>
            Joined as <strong>{joinedName}</strong>
          </p>
        ) : (
          <>
            <h2>Enter your name to join</h2>
            <form className="row" onSubmit={joinSession}>
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Your name"
                required
              />
              <button className="primary" type="submit" disabled={joining}>
                {joining ? "Joining..." : "Join Session"}
              </button>
            </form>
          </>
        )}
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Called numbers</h2>
        <div className="numbers-grid">
          {ALL_NUMBERS.map((number) => (
            <span key={number} className={`number-pill ${calledSet.has(number) ? "called" : ""}`}>
              {number}
            </span>
          ))}
        </div>
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Players in session</h2>
        <ul>
          {state.players.map((player) => (
            <li key={player.id}>
              {player.displayName} {player.role === "HOST" ? "(Caller)" : ""}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
