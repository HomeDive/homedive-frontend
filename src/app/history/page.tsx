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
  const [searches, setSearches] = useState<SearchHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Open login modal if user is not logged in when page loads (not closeable)
  useEffect(() => {
    if (!loading && !user && !hasCheckedAuthRef.current) {
      hasCheckedAuthRef.current = true;
      openLogin(false); // Cannot close if not logged in
    }
  }, [loading, user, openLogin]);

  // Only fetch when logged in so we never show 401 behind the modal
  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      setIsLoading(false);
      return;
    }

    const fetchSearches = async () => {
      try {
        setIsLoading(true);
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
      } finally {
        setIsLoading(false);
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

  return (
    <div className="page-wrapper is-fade-in">
      <section>
        <div className="container is-gap-60">
          <div className="flex-v-16">
            {isLoading && (
              <div className="body-medium neutral-600">Loading...</div>
            )}

            {error && (
              <div className="body-medium neutral-600">Error: {error}</div>
            )}

            {!isLoading && !error && searches.length === 0 && (
              <div className="body-medium neutral-600">No searches yet</div>
            )}

            {!isLoading && !error && searches.length > 0 && (
              <div className="history-table-wrapper">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th className="label-medium neutral-700">Search ID</th>
                      <th className="label-medium neutral-700">Query</th>
                      <th className="label-medium neutral-700">Created at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searches.map((item, index) => {
                      const searchId = getSearchId(item);
                      const userQuery = getUserQuery(item);
                      const createdAt = getCreatedAt(item);

                      return (
                        <tr key={searchId || index}>
                          <td className="body-small neutral-800">
                            {searchId ? (
                              <Link
                                href={`/search/${searchId}`}
                                className="history-link"
                              >
                                {searchId}
                              </Link>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="body-small neutral-800">
                            {userQuery || '-'}
                          </td>
                          <td className="body-small neutral-800">
                            {createdAt}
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
