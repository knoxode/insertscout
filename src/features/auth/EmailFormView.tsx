import { useState } from "react";
import type { AuthMode } from "@/src/features/auth/AuthBox";

type EmailFormViewProps = {
  mode: AuthMode;
  onSubmit: (data: {
    name?: string;
    email: string;
    password: string;
  }) => void;
  error: string | null;
  isLoading: boolean;
};

export default function EmailFormView({
  mode,
  onSubmit,
  error,
  isLoading,
}: EmailFormViewProps) {
  const buttonText = mode === "login" ? "Sign In" : "Sign Up";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit({ name, email, password });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">

      {mode === "register" && (
        <input
          type="text"
          required
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="
            w-full px-4 py-2 
            bg-neutral-700
            border border-neutral-700 
            rounded-md
            focus:border-indigo-500
            focus:ring-1 focus:ring-indigo-500
            outline-none
            transition
          "

        />
      )}

      <input
        type="email"
        required
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="
          w-full px-4 py-2 
          bg-neutral-700
          border border-neutral-700 
          rounded-md
          focus:border-indigo-500
          focus:ring-1 focus:ring-indigo-500
          outline-none
          transition
        "
      />

      <input
        type="password"
        required
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="
          w-full px-4 py-2 
          bg-neutral-700
          border border-neutral-700 
          rounded-md
          focus:border-indigo-500
          focus:ring-1 focus:ring-indigo-500
          outline-none
          transition
        "
      />

      {error && (
        <p className="text-red-500 text-sm text-center">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="
          w-full px-4 py-2 
          bg-indigo-600 
          hover:bg-indigo-500
          text-white
          rounded-md
          transition
        "
      >
        {isLoading ? "Working..." : buttonText}
      </button>

    </form>
  );
}

