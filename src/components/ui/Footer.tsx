import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-copyright body-small">© 2025, HomeDive Inc.</div>
        <Link href="/homedive-plus" className="homedive-plus-link">
          <span className="label-small" style={{ color: "var(--neutral-950)" }}>
            HomeDive
          </span>
          <svg
            width="8"
            height="8"
            viewBox="0 0 8 8"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0 4.68018V3.31982H7.40332V4.68018H0ZM3.02148 7.71533V0.284668H4.38184V7.71533H3.02148Z"
              fill="#24A890"
            />
          </svg>
        </Link>
        <div className="footer-flex">
          <Link href="/terms" className="footer-link body-small">
            Terms & Conditions
          </Link>
          <div className="footer-dot"></div>
          <Link href="/privacy" className="footer-link body-small">
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
