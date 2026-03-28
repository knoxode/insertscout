"use client";

import { useState } from "react";

export function SendTestEmailForm() {
  const [projectId, setProjectId] = useState("");
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string>("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("Sending...");

    const response = await fetch("/api/email/project-completed", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.WORKER_WEBHOOK_TOKEN ?? ""}`,
      },
      body: JSON.stringify({
        projectId,
        userId,
        message,
      }),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      setStatus(payload?.error?.message ?? payload?.error ?? "Failed");
      return;
    }

    setStatus(`Sent: ${payload?.data?.id ?? "ok"}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium">Project ID</label>
        <input
          className="border rounded px-3 py-2 w-full"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          placeholder="proj_123"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">User ID</label>
        <input
          className="border rounded px-3 py-2 w-full"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="user_123"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Message</label>
        <textarea
          className="border rounded px-3 py-2 w-full"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Your analysis is complete."
        />
      </div>

      <button type="submit" className="rounded bg-black px-4 py-2 text-white">
        Send email
      </button>

      {status ? <p className="text-sm">{status}</p> : null}
    </form>
  );
}
