"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLoginModal } from "@/contexts/LoginModalContext";
import { CONSTITUENCY_CODE_TO_NAME } from "@/lib/constants";
import ReportModal from "@/components/ui/ReportModal";
import "../../styles/components/reports.css";

/* ── Hardcoded test constituencies ── */
const TEST_CONSTITUENCY_CODES = ["E14001290", "E14001260", "E14001310"];

export default function Reports() {
  const { user, loading } = useAuth();
  const { openLogin } = useLoginModal();
  const hasCheckedAuthRef = useRef(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Auth gate
  useEffect(() => {
    if (!loading && !user && !hasCheckedAuthRef.current) {
      hasCheckedAuthRef.current = true;
      openLogin(false);
    }
  }, [loading, user, openLogin]);

  const fetchMetadata = useCallback(async (code: string) => {
    const res = await fetch(`/api/metadata/${code}`, { credentials: "include" });
    if (!res.ok) throw new Error(`Failed to fetch metadata for ${code}`);
    return res.json();
  }, []);

  const handleGenerate = useCallback(
    async (recipientName: string) => {
      setGenerating(true);
      try {
        // Fetch metadata for all test constituencies
        const metadataResults = await Promise.all(
          TEST_CONSTITUENCY_CODES.map(async (code) => {
            const data = await fetchMetadata(code);
            return {
              ...data,
              constituency_code: code,
              name: CONSTITUENCY_CODE_TO_NAME[code] ?? code,
            };
          })
        );

        // Dynamic import to keep bundle size down
        const [{ pdf }, { default: HomeDiveReport }] = await Promise.all([
          import("@react-pdf/renderer"),
          import("@/components/pdf/HomeDiveReport"),
        ]);

        const userName =
          user?.user_metadata?.full_name ||
          user?.user_metadata?.nickname ||
          "";

        const generatedDate = new Date().toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });

        const doc = (
          <HomeDiveReport
            userName={userName}
            recipientName={recipientName}
            constituencies={metadataResults}
            generatedDate={generatedDate}
          />
        );

        const blob = await pdf(doc).toBlob();

        // Trigger download
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `HomeDive-Report-${generatedDate.replace(/ /g, "-")}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setIsModalOpen(false);
      } catch (err) {
        console.error("Report generation failed:", err);
      } finally {
        setGenerating(false);
      }
    },
    [user, fetchMetadata]
  );

  return (
    <div className="reports-page-wrapper is-fade-in">
      <div className="reports-hero">
        <div className="flex-v-8">
          <h2 className="heading-large neutral-950">HomeDive Reports™</h2>
          <p className="body-medium neutral-500">
            Generate a downloadable PDF report comparing your favourite areas.
            <br />
            Share it with your estate agent, partner, or anyone helping with
            your search.
          </p>
        </div>
        {user && (
          <button
            type="button"
            className="report-generate-button label-medium"
            onClick={() => setIsModalOpen(true)}
          >
            Generate Report
          </button>
        )}
      </div>

      <ReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onGenerate={handleGenerate}
        generating={generating}
      />
    </div>
  );
}
