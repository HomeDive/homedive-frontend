'use client';

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';
import { FEATURE_LABELS, type FeatureKey } from '@/lib/features';

/* ───── Brand colour hex values ───── */
const BRAND = {
  50: '#F1FCF8',
  100: '#D1F6EB',
  200: '#A2EDD9',
  300: '#6CDCC2',
  400: '#40C4AA',
  500: '#24A890',
  600: '#1B8675',
  700: '#196C5F',
  800: '#19564E',
  900: '#194842',
  950: '#082B28',
};

const NEUTRAL = {
  0: '#FFFFFF',
  50: '#F6F6F6',
  100: '#E7E7E7',
  200: '#DADADA',
  300: '#B0B0B0',
  400: '#888888',
  500: '#6D6D6D',
  600: '#5D5D5D',
  700: '#4F4F4F',
  800: '#454545',
  900: '#3D3D3D',
  950: '#0A0A0A',
};

const BUCKET_COLORS: Record<string, string> = {
  Outstanding: BRAND[700],
  Great: BRAND[500],
  Good: BRAND[400],
  Average: NEUTRAL[400],
  Poor: '#DF1C41',
};

Font.register({
  family: 'Inter',
  fonts: [
    { src: '/fonts/Inter-Regular.ttf', fontWeight: 400 },
    { src: '/fonts/Inter-Medium.ttf', fontWeight: 500 },
  ],
});

/* ───── Key features to show in comparison (curated subset) ───── */
const KEY_FEATURES: FeatureKey[] = [
  'crimes_p1k_py',
  'naptan',
  'access_to_green_space',
  'air_quality%',
  'school_outcomes%',
  'gp_per_10k',
  'med_house_price_24£',
  'violence_and_sexual_offences_p1k_py',
  'restaurant_per_10k',
  'broadband%',
  'distance_from_hospital_km',
  'sports_facility_per_10k',
];

/* ───── Types ───── */
export interface ConstituencyData {
  constituency_code: string;
  name: string;
  [key: string]: { raw: number | null; bucket: string } | string;
}

interface HomeDiveReportProps {
  userName: string;
  recipientName: string;
  constituencies: ConstituencyData[];
  generatedDate: string;
}

/* ───── Styles ───── */
const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 48,
    paddingVertical: 56,
    fontFamily: 'Inter',
    backgroundColor: NEUTRAL[0],
  },

  /* Cover */
  coverPage: {
    paddingHorizontal: 48,
    paddingVertical: 0,
    fontFamily: 'Inter',
    backgroundColor: BRAND[500],
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  coverContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    paddingBottom: 56,
  },
  coverBadge: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  coverBadgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BRAND[400],
  },
  coverBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: BRAND[950],
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  coverTitle: {
    fontSize: 36,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: BRAND[50],
    lineHeight: 1.35,
  },
  coverSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: BRAND[200],
    lineHeight: 1.5,
  },
  coverDate: {
    fontSize: 10,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: BRAND[50],
    letterSpacing: 0.1,
    marginTop: 8,
  },
  coverDivider: {
    width: 64,
    height: 1,
    backgroundColor: BRAND[500],
    marginBottom: 18,
  },

  /* Page 2 – Criteria */
  sectionTitle: {
    fontSize: 22,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: NEUTRAL[950],
    marginBottom: 24,
  },
  sectionSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: NEUTRAL[700],
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bodyText: {
    fontSize: 11,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[600],
    letterSpacing: 0.1,
    lineHeight: 1.6,
    marginBottom: 16,
  },
  criteriaCard: {
    backgroundColor: NEUTRAL[50],
    borderRadius: 8,
    padding: 28,
    paddingLeft: 24,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: BRAND[400],
  },
  reassuranceText: {
    fontSize: 10,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[400],
    letterSpacing: 0.1,
    lineHeight: 1.6,
    marginTop: 12,
  },

  /* Page 3+ – Comparison */
  comparisonHeader: {
    display: 'flex',
    flexDirection: 'row',
    marginBottom: 12,
    gap: 0,
  },
  comparisonHeaderCell: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: BRAND[500],
  },
  comparisonHeaderCellFirst: {
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
  },
  comparisonHeaderCellLast: {
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  comparisonHeaderLabel: {
    width: 120,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  comparisonHeaderText: {
    fontSize: 10,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: NEUTRAL[0],
    textAlign: 'center',
  },
  comparisonHeaderLabelText: {
    fontSize: 10,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: NEUTRAL[700],
  },
  comparisonSubtitle: {
    fontSize: 11,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[500],
    letterSpacing: 0.1,
    marginTop: -10,
    marginBottom: 18,
  },
  comparisonRow: {
    display: 'flex',
    flexDirection: 'row',
    borderBottom: `1px solid ${NEUTRAL[100]}`,
  },
  comparisonRowAlt: {
    backgroundColor: NEUTRAL[50],
  },
  comparisonLabelCell: {
    width: 120,
    paddingVertical: 8,
    paddingHorizontal: 8,
    display: 'flex',
    justifyContent: 'center',
  },
  comparisonLabelText: {
    fontSize: 10,
    fontFamily: 'Inter',
    fontWeight: 500,
    color: NEUTRAL[700],
  },
  comparisonValueCell: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
  },
  bucketBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  bucketBadgeText: {
    fontSize: 8,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[0],
    textAlign: 'center',
  },
  rawValueText: {
    fontSize: 9,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[400],
    letterSpacing: 0.1,
    textAlign: 'center',
  },

  /* Footer */
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 48,
    right: 48,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 8,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[400],
    letterSpacing: 0.1,
  },
  footerPageNumber: {
    fontSize: 8,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[300],
    letterSpacing: 0.1,
  },

  /* Colour key */
  colourKey: {
    display: 'flex',
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    marginBottom: 8,
  },
  colourKeyItem: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  colourKeyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  colourKeyLabel: {
    fontSize: 8,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: NEUTRAL[500],
    letterSpacing: 0.1,
  },
});

/* ───── Helpers ───── */
function formatRaw(key: string, raw: number | null): string {
  if (raw === null) return 'N/A';
  if (key === 'med_house_price_24£') return `£${raw.toLocaleString()}`;
  if (key.endsWith('%')) return `${raw.toFixed(1)}%`;
  if (key.endsWith('km')) return `${raw.toFixed(1)} km`;
  return raw.toFixed(2);
}

/* ───── Component ───── */
export default function HomeDiveReport({
  userName,
  recipientName,
  constituencies,
  generatedDate,
}: HomeDiveReportProps) {
  return (
    <Document>
      {/* ── Cover Page ── */}
      <Page size="A4" style={styles.coverPage}>
        <View style={styles.coverContent}>
          <View style={styles.coverBadge}>
            <View style={styles.coverBadgeDot} />
            <Text style={styles.coverBadgeText}>HomeDive Report</Text>
          </View>
          <View style={styles.coverDivider} />
          <Text style={styles.coverTitle}>
            {userName
              ? `${userName}'s HomeDive Report`
              : 'Your HomeDive Report'}
          </Text>
          {recipientName ? (
            <Text style={styles.coverSubtitle}>
              Prepared for {recipientName}
            </Text>
          ) : null}
          <Text style={styles.coverDate}>{generatedDate}</Text>
        </View>
      </Page>

      {/* ── Search Criteria Page ── */}
      <Page size="A4" style={styles.page}>
        <Text style={styles.sectionTitle}>Search Criteria</Text>
        <View style={styles.criteriaCard}>
          <Text style={styles.sectionSubtitle}>About This Report</Text>
          <Text style={styles.bodyText}>
            This report compares {constituencies.length} areas based on your
            HomeDive search criteria. The areas analysed are:{' '}
            {constituencies.map((c) => c.name).join(', ')}.
          </Text>
          <Text style={styles.bodyText}>
            Each feature combines a raw value with a national comparison band
            where available. Bands are labelled Outstanding, Great, Good,
            Average, or Poor.
          </Text>
        </View>

        {/* Colour key */}
        <View style={styles.colourKey}>
          {Object.entries(BUCKET_COLORS).map(([label, colour]) => (
            <View key={label} style={styles.colourKeyItem}>
              <View
                style={[styles.colourKeyDot, { backgroundColor: colour }]}
              />
              <Text style={styles.colourKeyLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.reassuranceText}>
          All data is sourced from official UK datasets and reflects the most
          recent available figures.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>homedive.co</Text>
          <Text style={styles.footerPageNumber}>2</Text>
        </View>
      </Page>

      {/* ── Comparison Page ── */}
      <Page size="A4" style={styles.page}>
        <Text style={styles.sectionTitle}>Area Breakdown</Text>
        <Text style={styles.comparisonSubtitle}>
          Each metric is scored against national data and assigned a performance
          band.
        </Text>

        {/* Table header */}
        <View style={styles.comparisonHeader}>
          <View style={styles.comparisonHeaderLabel}>
            <Text style={styles.comparisonHeaderLabelText}>Feature</Text>
          </View>
          {constituencies.map((c, idx) => (
            <View
              key={c.constituency_code}
              style={[
                styles.comparisonHeaderCell,
                idx === 0 ? styles.comparisonHeaderCellFirst : {},
                idx === constituencies.length - 1
                  ? styles.comparisonHeaderCellLast
                  : {},
              ]}
            >
              <Text style={styles.comparisonHeaderText}>{c.name}</Text>
            </View>
          ))}
        </View>

        {/* Table rows */}
        {KEY_FEATURES.map((featureKey, rowIdx) => {
          const label = FEATURE_LABELS[featureKey] ?? featureKey;
          return (
            <View
              key={featureKey}
              style={[
                styles.comparisonRow,
                rowIdx % 2 === 1 ? styles.comparisonRowAlt : {},
              ]}
            >
              <View style={styles.comparisonLabelCell}>
                <Text style={styles.comparisonLabelText}>{label}</Text>
              </View>
              {constituencies.map((c) => {
                const val = c[featureKey] as
                  | { raw: number | null; bucket: string }
                  | undefined;
                const bucket = val?.bucket ?? 'N/A';
                const raw = val?.raw ?? null;
                const bgColour = BUCKET_COLORS[bucket] ?? NEUTRAL[100];
                const textColour = bucket === 'N/A' ? NEUTRAL[600] : NEUTRAL[0];

                return (
                  <View
                    key={c.constituency_code}
                    style={styles.comparisonValueCell}
                  >
                    <View
                      style={[
                        styles.bucketBadge,
                        { backgroundColor: bgColour },
                      ]}
                    >
                      <Text
                        style={[styles.bucketBadgeText, { color: textColour }]}
                      >
                        {bucket}
                      </Text>
                    </View>
                    <Text style={styles.rawValueText}>
                      {formatRaw(featureKey, raw)}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })}

        {/* Colour key */}
        <View style={styles.colourKey}>
          {Object.entries(BUCKET_COLORS).map(([label, colour]) => (
            <View key={label} style={styles.colourKeyItem}>
              <View
                style={[styles.colourKeyDot, { backgroundColor: colour }]}
              />
              <Text style={styles.colourKeyLabel}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>homedive.co</Text>
          <Text style={styles.footerPageNumber}>3</Text>
        </View>
      </Page>
    </Document>
  );
}
