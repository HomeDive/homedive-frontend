"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginModal } from "@/contexts/LoginModalContext";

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
  const [nickname, setNickname] = useState("");
  const { signIn, signUp, user } = useAuth();
  const { canClose, openLogin, forceClose } = useLoginModal();
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    setTab(initialTab);
    setError(null);
    setNickname("");
  }, [initialTab, isOpen]);

  // Close and reset modal when route changes
  useEffect(() => {
    // Only close if pathname actually changed (not on initial mount)
    if (prevPathnameRef.current !== pathname && isOpen) {
      // Reset modal state
      setTab(initialTab);
      setError(null);
      setSubmitting(false);
      setIsClosing(false);
      forceClose();
    }
    prevPathnameRef.current = pathname;
  }, [pathname, isOpen, initialTab, forceClose]);

  const handleClose = () => {
    // Allow closing if user is logged in (even if canClose was false)
    // or if canClose is true
    if (!canClose && !user) return; // Prevent closing if not allowed and user not logged in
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
      // Allow closing with Escape if canClose is true OR user is logged in
      if (e.key === "Escape" && isOpen && (canClose || user)) handleClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, canClose, user]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Allow closing on backdrop click if canClose is true OR user is logged in
    if (e.target === backdropRef.current && (canClose || user)) handleClose();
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
        : await signUp(email, password, nickname);
    setSubmitting(false);
    if (err) {
      setError(err.message);
      return;
    }
    // After successful login, handleClose will allow closing (checks user state)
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
        <div className="flex-v-12 login-modal-logo">
          <svg width="25" height="27" viewBox="0 0 25 27" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M10.9275 26.4208C11.8346 27.1905 13.1654 27.1905 14.0725 26.4208L24.142 17.877C24.6862 17.4152 25 16.7375 25 16.0237L25 2.43063C25 1.08827 23.9118 7.37211e-05 22.5694 7.37211e-05H17.7083C16.366 7.37211e-05 15.2778 1.08827 15.2778 2.43063L15.2778 7.97347C15.2778 8.16523 15.1223 8.32069 14.9306 8.32069L10.0694 8.32069C9.87768 8.32069 9.72222 8.16523 9.72222 7.97347L9.72222 2.43063C9.72222 1.08827 8.63402 7.37211e-05 7.29167 7.37211e-05H2.43055C1.0882 7.37211e-05 -1.19209e-06 1.08827 -1.19209e-06 2.43063L-1.19209e-06 16.0237C-1.19209e-06 16.7375 0.313763 17.4152 0.858038 17.877L10.9275 26.4208Z" fill="#24A890"/>
          </svg>
          <span className="label-medium neutral-950">
            {tab === "signin" ? "Sign in to HomeDive" : "Sign up to HomeDive"}
          </span>
        </div>

        <form className="login-modal-form flex-v-32 lhs" onSubmit={handleSubmit}>
          <div className="flex-v-32">
            {tab === "signup" && (
              <div className="flex-v-6 lhs">
                <label htmlFor="login-nickname" className="label-medium neutral-800">
                  Nickname
                </label>
                <input
                  id="login-nickname"
                  name="nickname"
                  type="text"
                  autoComplete="nickname"
                  className="login-modal-input"
                  placeholder="What shall we call you?"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  disabled={submitting}
                />
              </div>
            )}
            <div className="flex-v-6 lhs">
              <label htmlFor="login-email" className="label-medium neutral-800">
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="login-modal-input"
                placeholder="hen@homedive.com"
                disabled={submitting}
              />
            </div>
            <div className="flex-v-16">
              <div className="flex-v-6 lhs">
                <label htmlFor="login-password" className="label-medium neutral-800">
                  Password
                </label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete={tab === "signin" ? "current-password" : "new-password"}
                  required
                  className="login-modal-input"
                  placeholder="••••••••••••"
                  disabled={submitting}
                />
              </div>
              {tab === "signin" && (
                <button
                  type="button"
                  className="forgot-link body-small neutral-600"
                  onClick={() => {}}
                >
                  Forgot password?
                </button>
              )}
            </div>
          </div>
          {error && <p className="login-modal-error body-small">{error}</p>}
          <div className="flex-v-12 full-width">
            <button
              type="submit"
              className="login-modal-submit label-medium"
              disabled={submitting}
            >
              <div className="login-submit-glow"></div>
              {submitting ? "Please wait…" : tab === "signin" ? "Sign in" : "Sign up"}
            </button>
            <button
              type="button"
              className="login-modal-create-account label-medium"
              onClick={() => {
                setTab(tab === "signin" ? "signup" : "signin");
                setError(null);
              }}
            >
              {tab === "signin" ? "Create an account" : "I have an account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
