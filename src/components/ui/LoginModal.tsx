"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

type Tab = "signin" | "signup";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: Tab;
}

export default function LoginModal({
  isOpen,
  onClose,
  initialTab = "signin",
}: LoginModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const { signIn, signUp } = useAuth();

  useEffect(() => {
    setTab(initialTab);
    setError(null);
  }, [initialTab, isOpen]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      setError(null);
      setSubmitting(false);
      onClose();
    }, 150);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) handleClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === backdropRef.current) handleClose();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    if (!email || !password) {
      setError("Please enter email and password.");
      return;
    }
    setSubmitting(true);
    const { error: err } =
      tab === "signin"
        ? await signIn(email, password)
        : await signUp(email, password);
    setSubmitting(false);
    if (err) {
      setError(err.message);
      return;
    }
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div
      ref={backdropRef}
      className={`login-modal-backdrop ${isClosing ? "closing" : ""}`}
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className={`login-modal ${isClosing ? "closing" : ""}`}
      >
        <button
          type="button"
          className="login-modal-close"
          onClick={handleClose}
          aria-label="Close modal"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M7.75 7.75L16.25 16.25M16.25 7.75L7.75 16.25"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <h2 className="heading-small neutral-950">
          {tab === "signin" ? "Sign in" : "Sign up"}
        </h2>

        <form className="login-modal-form" onSubmit={handleSubmit}>
          <div className="login-modal-field">
            <label htmlFor="login-email" className="label-medium neutral-700">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="login-modal-input"
              placeholder="you@example.com"
              disabled={submitting}
            />
          </div>
          <div className="login-modal-field">
            <label htmlFor="login-password" className="label-medium neutral-700">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete={tab === "signin" ? "current-password" : "new-password"}
              required
              className="login-modal-input"
              placeholder="••••••••"
              disabled={submitting}
            />
            {tab === "signin" && (
              <button
                type="button"
                className="login-modal-forgot body-small"
                onClick={() => {}}
              >
                Forgot password?
              </button>
            )}
          </div>
          {error && <p className="login-modal-error body-small">{error}</p>}
          <button
            type="submit"
            className="login-modal-submit label-medium"
            disabled={submitting}
          >
            {submitting ? "Please wait…" : tab === "signin" ? "Sign in" : "Sign up"}
          </button>
        </form>

        <div className="body-small neutral-600">
          {tab === "signin" ? (
            <>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                className="login-modal-toggle"
                onClick={() => {
                  setTab("signup");
                  setError(null);
                }}
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                className="login-modal-toggle"
                onClick={() => {
                  setTab("signin");
                  setError(null);
                }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
