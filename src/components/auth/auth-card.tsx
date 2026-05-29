"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Mode = "login" | "register";

export function AuthCard({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [name, setName] = useState("Liz Martinez");
  const [email, setEmail] = useState("admin@etika.local");
  const [password, setPassword] = useState("EtikaFlow2026!");
  const [role, setRole] = useState("ADMIN");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    if (mode === "register") {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setMessage(payload.error ?? "Registration failed.");
        setIsLoading(false);
        return;
      }
    }

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setIsLoading(false);

    if (result?.error) {
      setMessage("Invalid credentials or database unavailable.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#070B14] p-4 text-white">
      <form className="panel grid w-full max-w-md gap-4 p-5" onSubmit={submit}>
        <div>
          <p className="eyebrow">ETIKA Flow AI</p>
          <h1 className="text-3xl font-semibold">{mode === "login" ? "Agent login" : "Create team account"}</h1>
          <p className="mt-2 text-sm leading-6 text-[#9CA3AF]">
            Secure workspace access with roles for admins, managers, agents, and viewers.
          </p>
        </div>

        {mode === "register" ? (
          <>
            <input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" />
            <select className="field" value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="ADMIN">Admin</option>
              <option value="MANAGER">Manager</option>
              <option value="AGENT">Agent</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </>
        ) : null}

        <input className="field" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" type="email" />
        <input
          className="field"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password"
          type="password"
        />

        {message ? <p className="rounded-[8px] border border-[#EB6E25]/30 bg-[#EB6E25]/10 p-3 text-sm text-[#FFB184]">{message}</p> : null}

        <button className="primary-button h-12" disabled={isLoading} type="submit">
          {isLoading ? "Working..." : mode === "login" ? "Sign in" : "Create account"}
        </button>

        <a className="text-center text-sm text-[#43B8BA]" href={mode === "login" ? "/register" : "/login"}>
          {mode === "login" ? "Create an account" : "I already have an account"}
        </a>
      </form>
    </main>
  );
}
