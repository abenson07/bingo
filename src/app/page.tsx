"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type SessionCreateResponse = {
  slug: string;
  hostToken: string;
  hostUrl: string;
  participantUrl: string;
};

export default function HomePage() {
  const [hostName, setHostName] = useState("");
  const [existingSlug, setExistingSlug] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [session, setSession] = useState<SessionCreateResponse | null>(null);

  async function createSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");

    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hostName }),
    });

    setCreating(false);

    if (!response.ok) {
      setError("Could not create session. Try again.");
      return;
    }

    const data = (await response.json()) as SessionCreateResponse;
    setSession(data);
  }

  return (
    <main className="page">
      <h1>Bingo Caller + Participant App</h1>
      <p>Create a session, share the participant URL, and call numbers as host.</p>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Create a session</h2>
        <form onSubmit={createSession} className="row">
          <input
            value={hostName}
            onChange={(event) => setHostName(event.target.value)}
            placeholder="Host name (optional)"
          />
          <button className="primary" type="submit" disabled={creating}>
            {creating ? "Creating..." : "Create Session"}
          </button>
        </form>
        {error ? <p style={{ color: "#b91c1c" }}>{error}</p> : null}
        {session ? (
          <div style={{ marginTop: "1rem" }}>
            <p>
              <strong>Host Link:</strong>{" "}
              <a href={session.hostUrl} target="_blank" rel="noreferrer">
                {session.hostUrl}
              </a>
            </p>
            <p>
              <strong>Participant Link:</strong>{" "}
              <a href={session.participantUrl} target="_blank" rel="noreferrer">
                {session.participantUrl}
              </a>
            </p>
          </div>
        ) : null}
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Open an existing session</h2>
        <div className="row">
          <input
            value={existingSlug}
            onChange={(event) => setExistingSlug(event.target.value.toUpperCase())}
            placeholder="Session code (e.g. A1B2C3)"
          />
          <Link
            href={existingSlug ? `/join/${existingSlug}` : "#"}
            style={{
              pointerEvents: existingSlug ? "auto" : "none",
              opacity: existingSlug ? 1 : 0.5,
            }}
          >
            Join as Participant
          </Link>
        </div>
      </section>
    </main>
  );
}
