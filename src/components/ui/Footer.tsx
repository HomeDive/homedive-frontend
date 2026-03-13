import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-copyright body-small">
          © {new Date().getFullYear()}, HomeDive Inc.
        </div>
        <div className="footer-centre-wrap">
          <Link href="/homedive-plus" className="footer-link">
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8.15108 16.5174C8.64091 16.933 9.35958 16.933 9.8494 16.5174L15.2869 11.9038C15.5808 11.6544 15.7502 11.2884 15.7502 10.903L15.7502 3.56269C15.7502 2.83782 15.1626 2.25019 14.4377 2.25019H11.8127C11.0879 2.25019 10.5002 2.83782 10.5002 3.56269L10.5002 6.55583C10.5002 6.65938 10.4163 6.74333 10.3127 6.74333L7.68774 6.74333C7.58419 6.74333 7.50024 6.65938 7.50024 6.55583V3.56269C7.50024 2.83782 6.91262 2.25019 6.18774 2.25019H3.56274C2.83787 2.25019 2.25024 2.83782 2.25024 3.56269L2.25024 10.903C2.25024 11.2884 2.41967 11.6544 2.71358 11.9038L8.15108 16.5174Z"
                fill="#24A890"
              />
            </svg>
            <div className="footer-plus-flex">
              <span className="label-small neutral-950">HomeDive</span>
              <svg
                width="8"
                height="8"
                viewBox="0 0 8 8"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4.00008 0.666504V3.99984M4.00008 3.99984V7.33317M4.00008 3.99984H0.666748M4.00008 3.99984H7.33341"
                  stroke="#24A890"
                  strokeWidth="1.33333"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </Link>
          <div className="footer-divider"></div>
          <Link href="/methodology" className="footer-link">
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M14.4375 13.6875C15.2659 13.6875 15.9375 13.0159 15.9375 12.1875V4.3125C15.9375 3.48407 15.2659 2.8125 14.4375 2.8125H3.5625C2.73407 2.8125 2.0625 3.48407 2.0625 4.3125V12.1875C2.0625 13.0159 2.73407 13.6875 3.5625 13.6875H14.4375Z"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5.8125 9.5625V10.6875"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 5.8125V10.6875"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12.1875 8.0625V10.6875"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M6.64271 14.063L6 16.3125"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11.3584 14.063L12.0011 16.3125"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-small neutral-950">Methodology</span>
          </Link>
          <Link href="/our-story" className="footer-link">
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M2.8125 4.3125C2.8125 3.48407 3.48407 2.8125 4.3125 2.8125H13.6875C14.5159 2.8125 15.1875 3.48407 15.1875 4.3125V12.1875C15.1875 13.0159 14.5159 13.6875 13.6875 13.6875H11.5319C11.3573 13.6875 11.188 13.7485 11.0535 13.8599L9.47977 15.1637C9.20092 15.3947 8.7969 15.3936 8.51947 15.161L6.97066 13.8627C6.83563 13.7495 6.66506 13.6875 6.48887 13.6875H4.3125C3.48407 13.6875 2.8125 13.0159 2.8125 12.1875V4.3125Z"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinejoin="round"
              />
              <path
                d="M11.438 8.00062C11.438 9.5586 9.20272 10.7101 8.99955 10.7101C8.7963 10.7101 6.56104 9.5586 6.56104 8.00062C6.56104 6.91688 7.23839 6.375 7.91572 6.375C8.59312 6.375 8.99955 6.78142 8.99955 6.78142C8.99955 6.78142 9.4059 6.375 10.0833 6.375C10.7606 6.375 11.438 6.91688 11.438 8.00062Z"
                stroke="#24A890"
                strokeWidth="1.125"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-small neutral-950">Our Story</span>
          </Link>
        </div>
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
