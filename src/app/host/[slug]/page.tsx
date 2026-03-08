"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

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

export default function HostPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;

  const [state, setState] = useState<SessionState | null>(null);
  const [callNumber, setCallNumber] = useState("");
  const [error, setError] = useState("");
  const [hostToken, setHostToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    if (!slug) {
      return;
    }

    const tokenFromUrl = searchParams.get("token");
    const storageKey = `host-token:${slug}`;
    const tokenFromStorage = window.localStorage.getItem(storageKey);
    const resolvedToken = tokenFromUrl ?? tokenFromStorage ?? "";

    if (tokenFromUrl) {
      window.localStorage.setItem(storageKey, tokenFromUrl);
    }

    setHostToken(resolvedToken);
  }, [searchParams, slug]);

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

  const participantLink = useMemo(() => {
    if (!slug || typeof window === "undefined") {
      return "";
    }
    return `${window.location.origin}/join/${slug}`;
  }, [slug]);

  async function submitCall(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!hostToken) {
      setError("Host token is missing from URL. Open the original host link.");
      return;
    }

    const value = Number(callNumber);
    setCalling(true);
    const response = await fetch(`/api/sessions/${slug}/calls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        value,
        hostToken,
      }),
    });
    setCalling(false);

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({ error: "Call failed." }))) as {
        error?: string;
      };
      setError(payload.error ?? "Call failed.");
      return;
    }

    setCallNumber("");
  }

  async function quickCall(value: number) {
    if (!hostToken || !slug) {
      setError("Missing host token.");
      return;
    }

    setError("");

    const response = await fetch(`/api/sessions/${slug}/calls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value, hostToken }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({ error: "Call failed." }))) as {
        error?: string;
      };
      setError(payload.error ?? "Call failed.");
    }
  }

  if (loading) {
    return (
      <main className="page">
        <p>Loading host view...</p>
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
  const playerCount = state.players.filter((player) => player.role === "PLAYER").length;

  return (
    <main className="page">
      <h1>Host Session: {state.slug}</h1>
      <p className="status">
        Players joined: {playerCount} | Calls made: {state.calledNumbers.length}
      </p>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Share participant URL</h2>
        <p>
          <a href={participantLink} target="_blank" rel="noreferrer">
            {participantLink}
          </a>
        </p>
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Call a number</h2>
        <form className="row" onSubmit={submitCall}>
          <input
            type="number"
            min={1}
            max={75}
            value={callNumber}
            onChange={(event) => setCallNumber(event.target.value)}
            placeholder="1-75"
          />
          <button className="primary" type="submit" disabled={calling}>
            {calling ? "Calling..." : "Call Number"}
          </button>
        </form>
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Quick call board</h2>
        <div className="numbers-grid">
          {ALL_NUMBERS.map((number) => (
            <button
              key={number}
              className={`number-pill ${calledSet.has(number) ? "called" : ""}`}
              onClick={() => void quickCall(number)}
              disabled={calledSet.has(number)}
            >
              {number}
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Called numbers</h2>
        <div className="row">
          {state.calledNumbers.length ? (
            state.calledNumbers.map((number) => (
              <span key={number} className="number-pill called" style={{ minWidth: "2.2rem" }}>
                {number}
              </span>
            ))
          ) : (
            <p>No calls yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}
