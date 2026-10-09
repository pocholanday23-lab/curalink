import type { ContractData } from "@/lib/contract";

/**
 * The Independent Contractor Agreement's wording, as data. Both renderers —
 * the on-screen/printable HTML (components/contract-document.tsx) and the
 * emailed PDF (components/contract-pdf.tsx) — read from here, so the two can
 * never drift apart. Change contract wording here only.
 */

/** A run of text; `bold` runs render strong. */
export type Run = string | { bold: string };
export type Paragraph = { runs: Run[]; indent?: boolean };

export const SIGNATORY_NAME = "Peter Pocholo Olanday";
export const SIGNATORY_TITLE = "Director";

export function fmtContractDate(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function money(n: number): string {
  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export type ContractContent = {
  companyName: string;
  title: string;
  intro: Paragraph[];
  recitals: string[];
  termSheet: [label: string, value: string][];
  termSheetNote: string;
  agreementIntro: string;
  clauses: { heading: string; paragraphs: string[] }[];
  witness: string;
  signatureUrl: string | null;
  contractorName: string;
  sow: { heading: string; paragraphs: Paragraph[] }[] | { custom: string };
};

export function buildContractContent(data: ContractData): ContractContent {
  const {
    companyName,
    companyAddress,
    contractorName,
    contractorAddress,
    endClientName,
    endClientAddress,
    agreementDate,
    engagementStart,
    engagementEnd,
    serviceFee: fee,
    sowNotes,
  } = data;
  const fmt = fmtContractDate;

  const engagementPeriod = engagementEnd
    ? `From ${fmt(engagementStart)} to ${fmt(
        engagementEnd
      )}, unless earlier terminated under this Agreement`
    : `Starting ${fmt(
        engagementStart
      )}, continuing until earlier terminated under this Agreement`;

  const serviceFee = fee
    ? `${fee.currency === "USD" ? "US$" : "₱"}${money(fee.amount)} per month, subject to the applicable Statement of Work`
    : "To be confirmed, subject to the applicable Statement of Work";

  return {
    companyName,
    title: "Independent Contractor Agreement",
    intro: [
      {
        runs: [
          `This INDEPENDENT CONTRACTOR AGREEMENT (“Agreement”) is made and entered into as of ${fmt(
            agreementDate
          )}, by and between:`,
        ],
      },
      {
        runs: [
          { bold: companyName },
          ` (the “Company”), with its principal place of business located at ${
            companyAddress ?? "the Company’s registered address"
          },`,
        ],
      },
      { runs: ["And"] },
      {
        runs: [
          { bold: contractorName },
          ` (“Independent Contractor”), an individual with his/her principal place of business located at ${
            contractorAddress ?? "the address on file"
          }.`,
        ],
      },
    ],
    recitals: [
      `WHEREAS, ${companyName} is engaged in providing business support and related services to clients, including the End Client identified in the applicable Statement of Work.`,
      `WHEREAS, ${companyName} wishes to engage the Independent Contractor as an independent service provider for specific services and deliverables,`,
      "WHEREAS, the Independent Contractor represents that he/she has the skill, tools, equipment, resources, and independent capacity necessary to perform such services.",
      "WHEREAS, the Parties intend this Agreement to govern an independent contractor relationship. The Agreement shall be interpreted consistently with the Contractor’s independent status and with the actual performance of the services.",
    ],
    termSheet: [
      ["Company", companyName],
      [
        "Independent Contractor",
        `${contractorName}${contractorAddress ? `, ${contractorAddress}` : ""}`,
      ],
      [
        "End Client",
        `${endClientName ?? "To be assigned"}${endClientAddress ? `, ${endClientAddress}` : ""}`,
      ],
      ["Engagement Type", "Independent Contractor Services Engagement"],
      ["Engagement Period", engagementPeriod],
      [
        "Services / Deliverables",
        "As stated in the applicable Statement of Work attached as Annex “A”, including the agreed service standards and key performance indicators.",
      ],
      ["Service Fee", serviceFee],
      [
        "Incentive / Commission",
        "Governed by a separate Incentive & Commission Agreement, if applicable. Not included in the base contract price above.",
      ],
      [
        "Payment Terms",
        "Payable upon invoice or billing statement and acceptance of Services, unless otherwise stated in the Statement of Work.",
      ],
      [
        "Independent Contractor's Tools",
        "Contractor shall provide his/her own equipment, tools, internet connection, workspace, and resources.",
      ],
      ["Governing Law", "Philippines"],
    ],
    termSheetNote:
      "In case of conflict between this Term Sheet and the main body of this Agreement, the main body of this Agreement shall prevail, unless the Parties expressly state otherwise in writing.",
    agreementIntro:
      "NOW, THEREFORE, for and in consideration of the premises and the mutual promises and agreements hereinafter set forth, Company and Independent Contractor agree as follows:",
    clauses: [
      {
        heading: "1. Engagement.",
        paragraphs: [
          "The Company hereby engages the services of Independent Contractor, and Independent Contractor agrees to provide, the services described further herein. The specific services, deliverables, timelines, service standards, fees, key performance indicators, payment terms, and other engagement-specific requirements shall be set out in a written Statement of Work attached as Annex “A”, which shall form an integral part of this Agreement once signed or approved by the parties. No Services shall be deemed authorized, and the Company shall not be liable to pay for any Services, unless such Services are covered by this Agreement and the applicable Statement of Work, or are otherwise expressly authorized in writing by the Company.",
          "The Independent Contractor shall perform only the services described in the applicable Statement of Work, and shall be responsible for completing and delivering the agreed Services or deliverables in accordance with it. The Company’s review or acceptance of deliverables shall not be construed as control over the manner, method, sequence, or means by which the Independent Contractor performs the Services.",
        ],
      },
      {
        heading: "2. Term and Termination.",
        paragraphs: [
          "The term of this Agreement shall be as stated in the Engagement Period above (the “Term”), unless earlier terminated as provided herein, or unless extended by mutual agreement expressed in writing signed by both parties prior to the expiration of the Term. Notwithstanding anything in this Agreement to the contrary: (a) either party may terminate this Agreement immediately upon written notice if the other party commits a material breach of any obligation under this Agreement; and (b) either party may terminate this Agreement without cause by giving the other party at least seven (7) days’ prior written notice.",
        ],
      },
      {
        heading: "3. Fees and Expenses; Services.",
        paragraphs: [
          "In consideration of the Services performed under this Agreement and the applicable Statement of Work, the Company shall pay the Independent Contractor the service fee stated above. Unless otherwise stated in the Statement of Work, service fees shall be payable upon submission of the Independent Contractor’s invoice or billing statement and upon the Company’s acceptance of the completed Services or deliverables. The Independent Contractor shall provide, maintain, and be responsible for, at his/her own expense, all equipment, tools, devices, internet connection, software, workspace, and other resources necessary for the performance of the Services, and shall retain control over the manner, method, sequence, and means of performing the Services, subject only to the agreed deliverables, timelines, service standards, confidentiality obligations, data security requirements, and lawful coordination requirements stated in this Agreement or the applicable Statement of Work.",
        ],
      },
      {
        heading: "4. Additional Requirements for Services to Be Performed.",
        paragraphs: [
          "Independent Contractor shall provide reasonable progress updates as may be necessary to confirm the status of agreed deliverables, timelines, and service requirements, for coordination and acceptance purposes only and not as supervision or control over the manner and means of performing the Services. The Independent Contractor shall perform the Services with reasonable skill, care, diligence, and professionalism, consistent with the applicable Statement of Work, and shall not assign, delegate, or subcontract the Services, in whole or in part, without the Company’s prior written consent.",
        ],
      },
      {
        heading: "5. Work Product and Intellectual Property.",
        paragraphs: [
          "All documents, reports, files, data, records, materials, outputs, work product, processes, content, deliverables, and other materials prepared, developed, produced, or submitted by the Independent Contractor in connection with the Services shall belong exclusively to the Company and/or the End Client, as applicable. To the fullest extent allowed by law, the Independent Contractor hereby assigns, transfers, and conveys to the Company all rights, title, and interest in and to such work product, including any applicable intellectual property rights, without need of further act or consideration.",
        ],
      },
      {
        heading: "6. Independent Contractor Relationship.",
        paragraphs: [
          "The Parties acknowledge and agree that the Contractor is engaged as an independent contractor and not as an employee, agent, partner, or representative of the Company or the End Client. The Contractor shall not be entitled to employee benefits provided by the Company to its employees, including paid leave, 13th month pay, health benefits, or other benefits arising from an employer-employee relationship, unless required by applicable law or separately agreed in writing. The Contractor shall be responsible for his/her own tax registration, tax filings, invoices or receipts, licenses, permits, and self-employed statutory contributions, subject to any applicable withholding tax obligations of the Company under existing laws and regulations. The Independent Contractor has no authority to represent, bind, negotiate for, incur obligations on behalf of, or make commitments for the Company or the End Client, unless expressly authorized in writing for a specific purpose.",
        ],
      },
      {
        heading: "7. Conflicts of Interest and Ethical Conduct.",
        paragraphs: [
          "The Independent Contractor shall avoid engagements that directly and materially conflict with the Services or create a substantial risk of unauthorized disclosure or misuse of Confidential Information, shall comply with all applicable laws and regulations, and agrees to refrain from any solicitation or recruitment (directly or indirectly) of any of Company’s employees during the term of this Agreement and for a period after its expiration or termination equal in duration to the duration of this Agreement.",
        ],
      },
      {
        heading: "8. Confidentiality and Non-Disclosure.",
        paragraphs: [
          "Independent Contractor agrees, during the Term of this Agreement and thereafter, to hold in confidence and not to directly or indirectly reveal, report, publish, disclose or transfer any Confidential Information (as commonly understood to include trade secrets, marketing data and plans, customer lists, product and process information, and similar non-public information disclosed to the Contractor through the engagement) to any other person or entity, or utilize it for any purpose except in the course of Services performed under this Agreement. Upon expiration or termination of this Agreement, the Contractor shall immediately return, delete, or surrender all documents, files, records, access credentials, work product, and materials containing Confidential Information or belonging to the Company or the End Client.",
        ],
      },
      {
        heading: "9. Representations and Warranties.",
        paragraphs: [
          "Independent Contractor represents and warrants that he/she has full legal capacity and authority to enter into this Agreement, that doing so will not violate any obligation owed to a third party, that he/she has the skill, experience, equipment, and independent capacity to perform the Services, that the Services and work product will not infringe any third-party right, and that he/she shall be responsible for his/her own tax, registration, licensing, invoicing, and self-employed contribution obligations, subject to applicable law.",
        ],
      },
      {
        heading: "10. Indemnity.",
        paragraphs: [
          "The Independent Contractor shall indemnify and hold the Company, its officers, directors, representatives, affiliates, and clients free and harmless from and against claims, losses, damages, liabilities, penalties, costs, and expenses, including reasonable attorney’s fees, arising from the Contractor’s breach of this Agreement, negligence, fraud, bad faith, or willful misconduct, unauthorized disclosure or misuse of Confidential Information, infringement of third-party rights, or failure to comply with his/her own tax, licensing, or registration obligations.",
        ],
      },
      {
        heading: "11. Non-Solicitation and Non-interference.",
        paragraphs: [
          "During the term of this Agreement and for one year after its expiration or termination, the Contractor shall not directly solicit, divert, or attempt to solicit or divert any client, customer, contractor, employee, vendor, business relation, or end client of the Company or the End Client with whom the Contractor had material contact through the engagement, nor interfere with any contract or business relationship involving the Company or the End Client.",
        ],
      },
      {
        heading: "12. Notices; 13. Force Majeure.",
        paragraphs: [
          "Any notice under this Agreement shall be in writing and delivered personally, by courier, registered mail, or electronic mail. Neither Party shall be liable for delay or failure to perform any obligation under this Agreement, except payment obligations already due, caused by events beyond the reasonable control of the affected Party.",
        ],
      },
      {
        heading: "14. Miscellaneous.",
        paragraphs: [
          "This Agreement contains the entire agreement of the parties with respect to its subject matter and cannot be modified except in writing signed by the party against whom enforcement is sought. The provisions on confidentiality, data security, intellectual property, return of materials, indemnity, non-solicitation, non-interference, and governing law shall survive expiration or termination. This Agreement is not assignable by the Independent Contractor. The validity and effect of this Agreement shall be governed by and construed in accordance with the laws of the Philippines. The Parties shall first attempt in good faith to resolve any dispute; if unresolved, any action shall be filed exclusively before the proper courts of Makati City, Philippines, unless the Parties agree in writing to mediation or arbitration.",
        ],
      },
    ],
    witness:
      "IN WITNESS WHEREOF, the parties hereto have executed this Independent Contractor Agreement as of the date first above written.",
    signatureUrl: data.signatureUrl,
    contractorName,
    sow: sowNotes
      ? { custom: sowNotes }
      : [
          {
            heading: "1. Services / Deliverables",
            paragraphs: [
              {
                runs: [
                  "The Independent Contractor shall render inbound sales and customer service support to the End Client (LumberFi, Inc.), including receiving and handling inbound calls, addressing customer inquiries, and setting appointments, consistent with the service standards and key performance indicators set out in Section 2 below.",
                ],
              },
            ],
          },
          {
            heading: "2. Key Performance Indicators / Service Standards",
            paragraphs: [
              { runs: ["The Parties agree that the following service standards shall apply:"] },
              {
                indent: true,
                runs: [
                  "a. The Independent Contractor shall make ",
                  { bold: "five hundred calls per week" },
                  "; and",
                ],
              },
              {
                indent: true,
                runs: [
                  "b. The Independent Contractor shall set a minimum of ",
                  { bold: "three appointments per week" },
                  ".",
                ],
              },
              {
                runs: [
                  "These service standards shall serve as agreed benchmarks for the expected output, quality, and timely completion of the Services, while preserving the Independent Contractor’s discretion as to the manner, method, and sequence of performing the work.",
                ],
              },
            ],
          },
        ],
  };
}
