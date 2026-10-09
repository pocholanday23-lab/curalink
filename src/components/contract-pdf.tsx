import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import {
  Document,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { ContractData } from "@/lib/contract";
import {
  buildContractContent,
  SIGNATORY_NAME,
  SIGNATORY_TITLE,
  type Paragraph,
} from "@/lib/contract-content";

/**
 * PDF rendering of the contract (emailed to the contractor). Wording comes
 * from lib/contract-content.ts, shared with the on-screen ContractDocument.
 * Uses the built-in Helvetica, which covers “ ” ’ – and US$, but not ₱ —
 * fine, since only USD contracts (issued from /admin/contracts) are emailed.
 */

const s = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 56,
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.45,
    color: "#000",
  },
  brand: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  brandName: { fontFamily: "Helvetica-Bold", fontSize: 13, marginLeft: 8 },
  title: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  h2: { fontFamily: "Helvetica-Bold", textTransform: "uppercase", marginBottom: 5 },
  p: { marginBottom: 7 },
  bold: { fontFamily: "Helvetica-Bold" },
  clauseHeading: { fontFamily: "Helvetica-Bold", marginBottom: 4 },
  // Horizontal rules only: react-pdf leaves stray vertical border fragments
  // at the bottom of a page when an unbreakable row moves to the next page.
  table: { marginBottom: 6 },
  tr: { flexDirection: "row", borderTopWidth: 0.75, borderColor: "#bbb" },
  trLast: { borderBottomWidth: 0.75 },
  th: { width: "33%", paddingVertical: 5, paddingRight: 8, fontFamily: "Helvetica-Bold" },
  td: { width: "67%", paddingVertical: 5 },
  note: { fontSize: 8.5, fontFamily: "Helvetica-Oblique", marginBottom: 16 },
  sigRow: { flexDirection: "row", marginTop: 8, marginBottom: 20 },
  sigCol: { width: "50%", paddingRight: 24 },
  sigSpace: { height: 46, justifyContent: "flex-end", marginTop: 10 },
  sigImage: { height: 42, objectFit: "contain", width: 140 },
  sigLine: { borderTopWidth: 0.75, borderColor: "#555", paddingTop: 3 },
  annexLabel: { fontFamily: "Helvetica-Bold", fontSize: 8.5, textAlign: "center", marginBottom: 2 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 56,
    right: 56,
    fontSize: 8,
    color: "#666",
  },
});


/** `marginBottom` overrides the default paragraph spacing (used after an indented list). */
function Para({ p, marginBottom }: { p: Paragraph; marginBottom?: number }) {
  return (
    <Text
      style={[
        s.p,
        p.indent ? { paddingLeft: 18, marginBottom: 3 } : {},
        marginBottom != null ? { marginBottom } : {},
      ]}
    >
      {p.runs.map((r, i) =>
        typeof r === "string" ? (
          r
        ) : (
          <Text key={i} style={s.bold}>
            {r.bold}
          </Text>
        )
      )}
    </Text>
  );
}

/** Company signature image: a /public path is read from disk, http(s) URLs are fetched by react-pdf. */
async function loadSignature(url: string | null) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  try {
    const file = path.join(process.cwd(), "public", url.replace(/^\/+/, ""));
    const data = await fs.readFile(file);
    const format = file.toLowerCase().endsWith(".png") ? "png" : "jpg";
    return { data, format } as const;
  } catch {
    return null;
  }
}

function ContractPdfDocument({
  data,
  signature,
}: {
  data: ContractData;
  signature: Awaited<ReturnType<typeof loadSignature>>;
}) {
  const c = buildContractContent(data);

  return (
    <Document title={`${c.title} — ${c.contractorName}`} author={c.companyName}>
      <Page size="A4" style={s.page}>
        {/* Fixed elements repeat only from where they first appear, so this goes first. */}
        <Text style={s.footer} fixed>
          {c.title} — {c.contractorName}
        </Text>

        <View style={s.brand}>
          <Svg viewBox="0 0 120 120" width={26} height={26}>
            <Path
              d="M88.3 31.7 A40 40 0 1 0 88.3 88.3"
              fill="none"
              stroke="#1f52ad"
              strokeWidth={22}
              strokeLinecap="round"
            />
          </Svg>
          <Text style={s.brandName}>{c.companyName}</Text>
        </View>

        <Text style={s.title}>{c.title}</Text>

        {c.intro.map((p, i) => (
          <Para key={i} p={p} />
        ))}

        <Text style={[s.h2, { marginTop: 6 }]}>Recitals</Text>
        {c.recitals.map((text, i) => (
          <Text key={i} style={s.p}>
            {text}
          </Text>
        ))}

        <Text style={[s.h2, { marginTop: 6 }]}>Term Sheet</Text>
        <View style={s.table}>
          {c.termSheet.map(([label, value], i) => (
            <View
              key={label}
              style={i === c.termSheet.length - 1 ? [s.tr, s.trLast] : s.tr}
              wrap={false}
            >
              <Text style={s.th}>{label}</Text>
              <Text style={s.td}>{value}</Text>
            </View>
          ))}
        </View>
        <Text style={s.note}>{c.termSheetNote}</Text>

        <Text style={s.h2}>Agreement</Text>
        <Text style={s.p}>{c.agreementIntro}</Text>

        {c.clauses.map((clause) => (
          <View key={clause.heading}>
            <Text style={s.clauseHeading} minPresenceAhead={40}>
              {clause.heading}
            </Text>
            {clause.paragraphs.map((text, i) => (
              <Text key={i} style={s.p}>
                {text}
              </Text>
            ))}
          </View>
        ))}

        <Text style={[s.p, { marginTop: 6 }]}>{c.witness}</Text>

        <View style={s.sigRow} wrap={false}>
          <View style={s.sigCol}>
            <Text style={s.bold}>COMPANY:</Text>
            <View style={s.sigSpace}>
              {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
              {signature && <Image src={signature} style={s.sigImage} />}
            </View>
            <View style={s.sigLine}>
              <Text>{SIGNATORY_NAME}</Text>
              <Text>{SIGNATORY_TITLE}</Text>
              <Text>{c.companyName}</Text>
            </View>
          </View>
          <View style={s.sigCol}>
            <Text style={s.bold}>INDEPENDENT CONTRACTOR:</Text>
            <View style={s.sigSpace} />
            <View style={s.sigLine}>
              <Text>{c.contractorName}</Text>
            </View>
          </View>
        </View>

        <View break>
          <Text style={s.annexLabel}>Annex “A”</Text>
          <Text style={s.title}>Statement of Work</Text>
          {"custom" in c.sow ? (
            <Text style={s.p}>{c.sow.custom}</Text>
          ) : (
            c.sow.map((section) => (
              <View key={section.heading}>
                <Text style={s.clauseHeading}>{section.heading}</Text>
                {section.paragraphs.map((p, i) => (
                  <Para
                    key={i}
                    p={p}
                    marginBottom={p.indent && !section.paragraphs[i + 1]?.indent ? 7 : undefined}
                  />
                ))}
              </View>
            ))
          )}
        </View>
      </Page>
    </Document>
  );
}

/** Render the contract to a PDF file in memory. */
export async function renderContractPdf(data: ContractData): Promise<Buffer> {
  const signature = await loadSignature(data.signatureUrl);
  return renderToBuffer(<ContractPdfDocument data={data} signature={signature} />);
}
