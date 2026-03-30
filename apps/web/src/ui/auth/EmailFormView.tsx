"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type Ref,
  type SubmitEventHandler,
} from "react";
import { sendToBetterAuth } from "@/lib/authPage/formSubmission";
import type { formFields } from "@/lib/authPage/formSubmission";
import type { AuthMode } from "@/ui/auth/AuthBox";

type FieldName = keyof formFields;

type ValidationError = {
  field: FieldName;
  message: string;
};

function validateForm(
  mode: AuthMode,
  form: formFields,
): ValidationError | null {
  if (mode === "register") {
    if (!form.name.trim()) {
      return { field: "name", message: "Full name is required." };
    }

    if (form.name.trim().length < 2) {
      return {
        field: "name",
        message: "Full name must be at least 2 characters.",
      };
    }
  }

  if (!form.email.trim()) {
    return { field: "email", message: "Email is required." };
  }

  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    return { field: "email", message: "Please enter a valid email address." };
  }

  if (!form.password) {
    return { field: "password", message: "Password is required." };
  }

  if (form.password.length < 8) {
    return {
      field: "password",
      message: "Password must be at least 8 characters.",
    };
  }

  return null;
}

type FormInputProps = {
  name: FieldName;
  type: string;
  placeholder: string;
  required?: boolean;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  error?: string | null;
  minLength?: number;
  maxLength?: number;
  inputRef?: Ref<HTMLInputElement>;
};

function FormInput({
  name,
  type,
  placeholder,
  required = false,
  value,
  onChange,
  disabled = false,
  error = null,
  minLength,
  maxLength,
  inputRef,
}: FormInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <input
        ref={inputRef}
        type={type}
        name={name}
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={onChange}
        disabled={disabled}
        minLength={minLength}
        maxLength={maxLength}
        className="
          w-full h-12 px-4
          bg-neutral-700
          border border-neutral-300
          rounded-md
          focus:border-green-400
          focus:ring-1 focus:ring-green-400
          hover:border-indigo-500
          hover:ring-1 hover:ring-indigo-500
          outline-none transition
          disabled:opacity-60 disabled:cursor-not-allowed
        "
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}

type EmailFormViewProps = {
  mode: AuthMode;
  onForgotPassword?: () => void;
  onSuccess?: () => void | Promise<void>;
};

export default function EmailFormView({
  mode,
  onForgotPassword,
  onSuccess,
}: EmailFormViewProps) {
  const [form, setForm] = useState<formFields>({
    name: "",
    email: "",
    password: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] =
    useState<ValidationError | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const buttonText =
    mode === "login"
      ? isSubmitting
        ? "Logging in..."
        : "Log In"
      : isSubmitting
        ? "Signing up..."
        : "Sign Up";

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name as FieldName]: value }));

    if (validationError?.field === name) {
      setValidationError(null);
    }

    if (successMessage) {
      setSuccessMessage(null);
    }
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();

    const error = validateForm(mode, form);
    if (error) {
      setValidationError(error);

      if (error.field === "name") nameRef.current?.focus();
      if (error.field === "email") emailRef.current?.focus();
      if (error.field === "password") passwordRef.current?.focus();

      return;
    }

    setIsSubmitting(true);
    setValidationError(null);
    setSuccessMessage(null);

    try {
      const result = await sendToBetterAuth({ mode, form });

      if (result?.error) {
        setValidationError({
          field: "password",
          message: result.error.message ?? "Something went wrong.",
        });
        return;
      }

      if (mode === "login") {
        await onSuccess?.();
        return;
      }

      setSuccessMessage("Check your email to verify your account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
      {mode === "register" && (
        <FormInput
          inputRef={nameRef}
          name="name"
          type="text"
          placeholder="Full Name"
          required
          value={form.name}
          onChange={handleChange}
          disabled={isSubmitting}
          error={
            validationError?.field === "name" ? validationError.message : null
          }
        />
      )}

      <FormInput
        inputRef={emailRef}
        name="email"
        type="email"
        placeholder="Email"
        required
        value={form.email}
        onChange={handleChange}
        disabled={isSubmitting}
        error={
          validationError?.field === "email" ? validationError.message : null
        }
      />

      <FormInput
        inputRef={passwordRef}
        name="password"
        type="password"
        placeholder="Password"
        required
        value={form.password}
        onChange={handleChange}
        disabled={isSubmitting}
        minLength={8}
        maxLength={128}
        error={
          validationError?.field === "password" ? validationError.message : null
        }
      />

      {mode === "login" && onForgotPassword && (
        <button
          type="button"
          onClick={onForgotPassword}
          disabled={isSubmitting}
          className="self-end text-sm text-neutral-400 underline hover:text-neutral-200 transition-colors disabled:opacity-60"
        >
          Forgot password?
        </button>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className={`
          w-full h-12 px-4 rounded-lg text-white transition
          ${
            isSubmitting
              ? "bg-indigo-900 cursor-not-allowed opacity-80"
              : "bg-indigo-600 hover:bg-indigo-400"
          }
        `}
      >
        {buttonText}
      </button>

      {successMessage && (
        <p className="text-sm text-green-400">{successMessage}</p>
      )}
    </form>
  );
}
