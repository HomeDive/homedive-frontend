'use client';

import { PERSONA_QUERIES } from '@/lib/constants';

export type CuratedPersonaLinksProps = {
  startPersonaPreview: (query: string) => void;
  stopPersonaPreview: () => void;
  handlePersonaClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    query: string,
  ) => void;
};

export function CuratedPersonaLinks({
  startPersonaPreview,
  stopPersonaPreview,
  handlePersonaClick,
}: CuratedPersonaLinksProps) {
  return (
    <div className="flex-v-24">
      <span className="body-medium neutral-950">
        Explore one of our curated searches below. Feel free to edit!
      </span>
      <div className="flex-v-16">
        <div className="flex-h-16">
          <a
            href="#"
            className="flex-h-6 persona-link"
            onMouseEnter={() =>
              startPersonaPreview(PERSONA_QUERIES.socialButterfly)
            }
            onMouseLeave={stopPersonaPreview}
            onClick={(event) =>
              handlePersonaClick(event, PERSONA_QUERIES.socialButterfly)
            }
          >
            <div className="persona-icon">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 21.25C16.8325 21.25 20.75 17.3325 20.75 12.5C20.75 11.6044 20.6154 10.7401 20.3654 9.92647H4M12 3.75C7.16751 3.75 3.25 7.66751 3.25 12.5C3.25 13.3956 3.38457 14.2599 3.63459 15.0735H20"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 21.25C13.7949 21.25 15.25 17.3325 15.25 12.5C15.25 7.66751 13.7949 3.75 12 3.75C10.2051 3.75 8.75 7.66751 8.75 12.5C8.75 17.3325 10.2051 21.25 12 21.25Z"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 3.5V1.75"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M5.89045 18.5352L5.40769 17.28C5.34281 17.1113 5.18074 17 5 17C4.81926 17 4.65719 17.1113 4.59231 17.28L4.10955 18.5352C4.00797 18.7993 3.79927 19.008 3.53518 19.1095L2.28 19.5923C2.11131 19.6572 2 19.8193 2 20C2 20.1807 2.11131 20.3428 2.28 20.4077L3.53518 20.8905C3.79927 20.992 4.00797 21.2007 4.10955 21.4648L4.59231 22.72C4.65719 22.8887 4.81926 23 5 23C5.18074 23 5.34281 22.8887 5.40769 22.72L5.89045 21.4648C5.99203 21.2007 6.20073 20.992 6.46482 20.8905L7.72 20.4077C7.88869 20.3428 8 20.1807 8 20C8 19.8193 7.88869 19.6572 7.72 19.5923L6.46482 19.1095C6.20073 19.008 5.99203 18.7993 5.89045 18.5352Z"
                  fill="#5D5D5D"
                />
                <path
                  d="M20.5655 2.86018L19.9756 1.32667C19.8999 1.12986 19.7109 1 19.5 1C19.2891 1 19.1001 1.12986 19.0244 1.32667L18.4345 2.86018C18.333 3.12427 18.1243 3.33297 17.8602 3.43455L16.3267 4.02436C16.1299 4.10005 16 4.28914 16 4.5C16 4.71086 16.1299 4.89995 16.3267 4.97564L17.8602 5.56545C18.1243 5.66703 18.333 5.87573 18.4345 6.13982L19.0244 7.67333C19.1001 7.87014 19.2891 8 19.5 8C19.7109 8 19.8999 7.87014 19.9756 7.67333L20.5655 6.13982C20.667 5.87573 20.8757 5.66703 21.1398 5.56545L22.6733 4.97564C22.8701 4.89995 23 4.71086 23 4.5C23 4.28914 22.8701 4.10005 22.6733 4.02436L21.1398 3.43455C20.8757 3.33297 20.667 3.12427 20.5655 2.86018Z"
                  fill="#5D5D5D"
                />
              </svg>
            </div>
            <div className="persona-badge">
              <span className="label-medium neutral-900">Social Butterfly</span>
            </div>
          </a>
          <a
            href="#"
            className="flex-h-6 persona-link is-placeholder"
            onMouseEnter={() => startPersonaPreview(PERSONA_QUERIES.newNester)}
            onMouseLeave={stopPersonaPreview}
            onClick={(event) =>
              handlePersonaClick(event, PERSONA_QUERIES.newNester)
            }
          >
            <div className="persona-icon">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.75 11.75C8.05785 12.891 7.68107 14.1367 7.76046 15.75"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15.25 11.75C15.9421 12.891 16.3189 14.1367 16.2395 15.75"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 19.25C11.2245 19.9167 12.7755 19.9167 14.5 19.25"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 18.625C9.5 20.0747 8.32475 21.25 6.875 21.25C5.42525 21.25 4.25 20.0747 4.25 18.625C4.25 17.1753 5.42525 16 6.875 16C8.32475 16 9.5 17.1753 9.5 18.625Z"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M19.75 18.625C19.75 20.0747 18.5747 21.25 17.125 21.25C15.6753 21.25 14.5 20.0747 14.5 18.625C14.5 17.1753 15.6753 16 17.125 16C18.5747 16 19.75 17.1753 19.75 18.625Z"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.25 11.5L5.29667 12.3204C4.38259 12.5743 3.75 13.4065 3.75 14.3552C3.75 14.8975 3.9586 15.419 4.3326 15.8117L4.75 16.25"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15.75 11.5L18.7033 12.3204C19.6174 12.5743 20.25 13.4065 20.25 14.3552C20.25 14.8975 20.0414 15.419 19.6674 15.8117L19.25 16.25"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 2.75C11.2137 2.75 10.468 2.90892 9.7996 3.19347C9.38606 2.91334 8.88894 2.75 8.35417 2.75C6.91593 2.75 5.75 3.93147 5.75 5.38889C5.75 6.25224 6.15914 7.01875 6.79167 7.50019C6.79178 10.1235 9.12359 12.25 12 12.25C14.8764 12.25 17.2082 10.1235 17.2083 7.50019C17.8409 7.01875 18.25 6.25224 18.25 5.38889C18.25 3.93147 17.0841 2.75 15.6458 2.75C15.1111 2.75 14.6139 2.91334 14.2004 3.19348C13.532 2.90892 12.7863 2.75 12 2.75Z"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.9554 8.10982C10.5727 8.18767 10.3796 8.53558 10.5808 8.82263C10.875 9.24226 11.3626 9.75 12 9.75C12.6374 9.75 13.125 9.24226 13.4192 8.82263C13.6204 8.53558 13.4273 8.18767 13.0446 8.10982C12.3248 7.96339 11.6752 7.96339 10.9554 8.10982Z"
                  fill="#5D5D5D"
                />
              </svg>
            </div>
            <div className="persona-badge">
              <span className="label-medium neutral-900">New Nester</span>
            </div>
          </a>
          <a
            href="#"
            className="flex-h-6 persona-link is-placeholder"
            onMouseEnter={() =>
              startPersonaPreview(PERSONA_QUERIES.countryBumpkin)
            }
            onMouseLeave={stopPersonaPreview}
            onClick={(event) =>
              handlePersonaClick(event, PERSONA_QUERIES.countryBumpkin)
            }
          >
            <div className="persona-icon">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.75 20.25H20.25"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11.5 20C11.5 17 10.5 16 9 14.5"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 20C8 18 7.5 17.5 5 16"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M13 19.5C13 17.75 14 16.875 15 16"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 19.5C16.5 18.5857 17.5 17.5 19 16.5"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15.0147 7.75071L13.5126 7.75049C12.2018 7.75029 11.0426 8.60112 10.6499 9.8517L10.25 11.1253L13.6049 11.8381C14.8506 12.1028 16.1502 11.8822 17.2388 11.2214L19.25 10.0004"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M18.2517 3.75H14.2646C13.2182 3.75 12.19 4.02366 11.282 4.54383L4.84777 8.22997C4.50828 8.42446 4.36895 8.84286 4.52406 9.20205C5.01722 10.3441 6.327 10.8894 7.48491 10.4349L10.5017 9.25056"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="persona-badge">
              <span className="label-medium neutral-900">Country Bumpkin</span>
            </div>
          </a>
        </div>
        <div className="flex-h-16">
          <a
            href="#"
            className="flex-h-6 persona-link is-placeholder"
            onMouseEnter={() => startPersonaPreview(PERSONA_QUERIES.calmSeeker)}
            onMouseLeave={stopPersonaPreview}
            onClick={(event) =>
              handlePersonaClick(event, PERSONA_QUERIES.calmSeeker)
            }
          >
            <div className="persona-icon">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.75 8.75H8.25L3.75 15.25H8.25"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11.75 2.75H15.75L11.75 8.25H15.75"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12.75 12.75H19.25L12.75 21.25H19.25"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="persona-badge">
              <span className="label-medium neutral-900">Calm Seeker</span>
            </div>
          </a>
          <a
            href="#"
            className="flex-h-6 persona-link is-placeholder"
            onMouseEnter={() =>
              startPersonaPreview(PERSONA_QUERIES.cultureVulture)
            }
            onMouseLeave={stopPersonaPreview}
            onClick={(event) =>
              handlePersonaClick(event, PERSONA_QUERIES.cultureVulture)
            }
          >
            <div className="persona-icon">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M21.25 19.5C21.6642 19.5 22 19.8358 22 20.25C22 20.6642 21.6642 21 21.25 21H2.75C2.33579 21 2 20.6642 2 20.25C2 19.8358 2.33579 19.5 2.75 19.5H21.25Z"
                  fill="#5D5D5D"
                />
                <path
                  d="M3.93284 6.48847L11.2062 3.34324C11.7127 3.1242 12.2873 3.1242 12.7938 3.34324L20.0672 6.48847C20.7852 6.79896 21.25 7.50641 21.25 8.28867C21.25 9.37186 20.3719 10.25 19.2887 10.25H4.7113C3.62811 10.25 2.75 9.37186 2.75 8.28867C2.75 7.50641 3.21484 6.79896 3.93284 6.48847Z"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M3.75 20V10.5"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M20.25 20V10.5"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.25 20V13.75"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.75 20V13.75"
                  stroke="#5D5D5D"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 8C12.5523 8 13 7.55228 13 7C13 6.44772 12.5523 6 12 6C11.4477 6 11 6.44772 11 7C11 7.55228 11.4477 8 12 8Z"
                  fill="#5D5D5D"
                />
              </svg>
            </div>
            <div className="persona-badge">
              <span className="label-medium neutral-900">Culture Vulture</span>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
}
