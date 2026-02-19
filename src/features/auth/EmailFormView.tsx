"use client";

import { useState } from "react";
import type { SubmitEventHandler } from "react";
import { submitAuthAction } from "@/src/lib/authPage/authAction";
import type { formFields } from "@/src/lib/authPage/formSubmission";
import type { AuthMode } from "@/src/features/auth/AuthBox";

type FormInputProps = {
  name: keyof formFields;
  type: string;
  placeholder: string;
  required?: boolean;
  value: string;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
};

function FormInput({
  name,
  type,
  placeholder,
  required = false,
  value,
  onChange,
}: FormInputProps) {
  return (
    <input
      type={type}
      name={name}
      placeholder={placeholder}
      required={required}
      value={value}
      onChange={onChange}
      className="
        w-full
        px-4 py-2
        bg-neutral-700 
        border border-neutral-300
        rounded-md
        focus:border-green-400
        focus:ring-1 focus:ring-green-400
        hover:border-indigo-500
        hover:ring-1 hover:ring-indigo-500
        outline-none
        transition
      "
    />
  );
}

export default function EmailFormView({ mode }: { mode: AuthMode }) {
  const buttonText = mode === "login" ? "Log In" : "Sign Up";
  const [form, setForm] = useState<formFields>({
    fullName: "",
    email: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name as keyof formFields]: value }));
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    await submitAuthAction(mode, form);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
      {mode === "register" && (
        <FormInput
          name="fullName"
          type="text"
          placeholder="Full Name"
          required
          value={form.fullName}
          onChange={handleChange}
        />
      )}

      <FormInput
        name="email"
        type="email"
        placeholder="Email"
        required
        value={form.email}
        onChange={handleChange}
      />

      <FormInput
        name="password"
        type="password"
        placeholder="Password"
        required
        value={form.password}
        onChange={handleChange}
      />
      <button
        type="submit"
        className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-400"
      >
        {buttonText}
      </button>
    </form>
  );
}
