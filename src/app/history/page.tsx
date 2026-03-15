'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SearchHistoryItem } from '@/lib/constants';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useAuth } from '@/contexts/AuthContext';
import '../../styles/components/history.css';

export default function History() {
  const { openLogin } = useLoginModal();
  const { user, loading } = useAuth();
  const hasCheckedAuthRef = useRef(false);
  const copyFeedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [searches, setSearches] = useState<SearchHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedSearchId, setCopiedSearchId] = useState<string | null>(null);

  // Open login modal if user is not logged in when page loads (not closeable)
  useEffect(() => {
    if (!loading && !user && !hasCheckedAuthRef.current) {
      hasCheckedAuthRef.current = true;
      openLogin(false); // Cannot close if not logged in
    }
  }, [loading, user, openLogin]);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimeoutRef.current) {
        clearTimeout(copyFeedbackTimeoutRef.current);
      }
    };
  }, []);

  // Only fetch when logged in so we never show 401 behind the modal
  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      return;
    }

    const fetchSearches = async () => {
      try {
        setError(null);
        const res = await fetch('/api/searches', {
          credentials: 'include',
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch searches: ${res.status}`);
        }

        const data = await res.json();

        // Normalise response: handle both array and { searches: [...] } formats
        let searchesArray: SearchHistoryItem[] = [];
        if (Array.isArray(data)) {
          searchesArray = data;
        } else if (data.searches && Array.isArray(data.searches)) {
          searchesArray = data.searches;
        }

        setSearches(searchesArray);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load search history',
        );
      }
    };

    fetchSearches();
  }, [loading, user]);

  const getSearchId = (item: SearchHistoryItem): string => item.searchId ?? '';
  const getUserQuery = (item: SearchHistoryItem): string =>
    item.userQuery ?? '';
  const getCreatedAt = (item: SearchHistoryItem): string =>
    new Date(item.createdAt).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  const handleCopySearchId = async (searchId: string) => {
    if (!searchId) return;
    try {
      await navigator.clipboard.writeText(searchId);
      setCopiedSearchId(searchId);
      if (copyFeedbackTimeoutRef.current) {
        clearTimeout(copyFeedbackTimeoutRef.current);
      }
      copyFeedbackTimeoutRef.current = setTimeout(() => {
        setCopiedSearchId(null);
      }, 2000);
    } catch {
      // Fail silently if clipboard API is unavailable.
    }
  };
  const searchesNewestFirst = [...searches].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <div className="page-wrapper is-fade-in">
      <section className="section is-hero">
        <div className="container is-gap-60">
          <div className="flex-v-16">
            {error && (
              <div className="body-medium neutral-600">Error: {error}</div>
            )}

            {!error && searches.length === 0 && (
              <div className="body-medium neutral-600">No searches yet</div>
            )}

            {!error && searches.length > 0 && (
              <div className="history-table-wrapper">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>
                        <div className="history-label-flex">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M3.125 13.4191V16.875C3.125 14.1455 5.41667 13.4191 7.5 13.4191C10.9702 13.4191 13.8815 10.0956 11.7297 7.41422C14.5551 7.41422 15.7133 5.34262 16.875 3.125H13.4507C7.74798 3.125 3.125 7.73383 3.125 13.4191Z"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span className="label-medium neutral-950">
                            Prompt
                          </span>
                        </div>
                      </th>
                      <th>
                        <div className="history-label-flex">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M10 6.45837V10L12.9167 12.9167"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M2.29199 3.95837V7.29171H5.62533"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M2.70801 12.5694C3.76775 15.5633 6.6272 17.7083 9.98834 17.7083C14.2518 17.7083 17.708 14.2571 17.708 9.99996C17.708 5.74277 14.2518 2.29163 9.98834 2.29163C6.78974 2.29163 4.04548 4.23418 2.87423 7.00228"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span className="label-medium neutral-950">
                            Created at
                          </span>
                        </div>
                      </th>
                      <th>
                        <div className="history-label-flex">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M6.875 3.125H4.79167C3.87119 3.125 3.125 3.87119 3.125 4.79167V6.875"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M13.125 3.125H15.2083C16.1288 3.125 16.875 3.87119 16.875 4.79167V6.875"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M16.875 13.125V15.2083C16.875 16.1288 16.1288 16.875 15.2083 16.875H13.125"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M6.875 16.875H4.79167C3.87119 16.875 3.125 16.1288 3.125 15.2083V13.125"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M7.29199 8.125H12.7087"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                            />
                            <path
                              d="M7.29199 11.875H11.042"
                              stroke="#5D5D5D"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                            />
                          </svg>
                          <span className="label-medium neutral-950">
                            Search ID
                          </span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchesNewestFirst.map((item, index) => {
                      const searchId = getSearchId(item);
                      const userQuery = getUserQuery(item);
                      const createdAt = getCreatedAt(item);

                      return (
                        <tr key={searchId || index}>
                          <td className="body-small neutral-800">
                            <span className="history-prompt-text">
                              {userQuery || '-'}
                            </span>
                          </td>
                          <td className="body-small neutral-800">
                            {createdAt}
                          </td>
                          <td className="body-small neutral-800">
                            {searchId ? (
                              <div className="flex-h-10">
                                <button
                                  type="button"
                                  className={`history-copy-button ${
                                    copiedSearchId === searchId
                                      ? 'is-copied'
                                      : ''
                                  }`}
                                  onClick={() => handleCopySearchId(searchId)}
                                >
                                  <span className="history-copy-icon-stack">
                                    <div className="history-copy-icon-layer history-copy-icon-layer-copied">
                                      <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 18 18"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                      >
                                        <path
                                          d="M9 15.9375C12.8315 15.9375 15.9375 12.8315 15.9375 9C15.9375 5.16852 12.8315 2.0625 9 2.0625C5.16852 2.0625 2.0625 5.16852 2.0625 9C2.0625 12.8315 5.16852 15.9375 9 15.9375Z"
                                          stroke="#5D5D5D"
                                          strokeWidth="1.125"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                        <path
                                          d="M5.8125 9.69233L7.92188 11.8125L11.4375 6.5625"
                                          stroke="#5D5D5D"
                                          strokeWidth="1.125"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </div>
                                    <div className="history-copy-icon-layer history-copy-icon-layer-default">
                                      <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 18 18"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                      >
                                        <path
                                          d="M5.8125 5.8125V4.3125C5.8125 3.48407 6.48407 2.8125 7.3125 2.8125H13.6875C14.5159 2.8125 15.1875 3.48407 15.1875 4.3125V10.695C15.1875 11.5235 14.5159 12.195 13.6875 12.195H12.1875M2.8125 7.3125V13.6875C2.8125 14.5159 3.48407 15.1875 4.3125 15.1875H10.6875C11.5159 15.1875 12.1875 14.5159 12.1875 13.6875V7.3125C12.1875 6.48407 11.5159 5.8125 10.6875 5.8125H4.3125C3.48407 5.8125 2.8125 6.48407 2.8125 7.3125Z"
                                          stroke="#5D5D5D"
                                          strokeWidth="1.125"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </div>
                                  </span>
                                  <span className="history-copy-text-stack">
                                    <span className="history-copy-text history-copy-text-copied label-small neutral-800">
                                      Copied!
                                    </span>
                                    <span className="history-copy-text history-copy-text-default label-small neutral-800">
                                      Copy ID
                                    </span>
                                  </span>
                                </button>
                                <Link
                                  href={`/search/${searchId}`}
                                  className="quick-search-button"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 18 18"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                  >
                                    <path
                                      d="M13.5 12.75L15.9375 15.1875"
                                      stroke="white"
                                      strokeWidth="1.125"
                                      strokeLinecap="round"
                                    />
                                    <path
                                      d="M2.78046 12.1308L5.93836 8.44665C6.18029 8.16435 6.64129 8.36828 6.59518 8.7372L6.37484 10.4998H8.18452C8.50492 10.4998 8.67772 10.8757 8.46922 11.1189L5.31133 14.8031C5.0694 15.0854 4.6084 14.8815 4.65451 14.5126L4.87484 12.7498H3.06517C2.7448 12.7498 2.57195 12.3741 2.78046 12.1308Z"
                                      fill="white"
                                    />
                                    <path
                                      d="M9 14.4375C12.4172 14.4375 15.1875 11.6672 15.1875 8.25C15.1875 4.83274 12.4172 2.0625 9 2.0625C5.58274 2.0625 2.8125 4.83274 2.8125 8.25"
                                      stroke="white"
                                      strokeWidth="1.125"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                  <span className="label-small neutral-0">
                                    Search again
                                  </span>
                                </Link>
                              </div>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
