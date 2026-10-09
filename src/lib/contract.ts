import "server-only";
import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/company";

export type ContractFee = { amount: number; currency: "PHP" | "USD" };

export type ContractData = {
  companyName: string;
  companyAddress: string | null;
  signatureUrl: string | null;
  contractorName: string;
  contractorAddress: string | null;
  endClientName: string | null;
  endClientAddress: string | null;
  projectName: string | null;
  agreementDate: Date;
  engagementStart: Date;
  engagementEnd: Date | null;
  /**
   * Monthly service fee. Onboarding contracts state PHP; contracts issued
   * from /admin/contracts state the USD compensation.
   */
  serviceFee: ContractFee | null;
  sowNotes: string | null;
};

/**
 * Everything needed to render the contract for a confirmed onboarding
 * invite. Returns null if the invite isn't confirmed yet (no contract to
 * show) or its account/assignment can't be found.
 */
export async function getContractData(
  inviteId: string
): Promise<ContractData | null> {
  const invite = await prisma.onboardingInvite.findUnique({
    where: { id: inviteId },
  });
  if (!invite || !invite.confirmedAt || !invite.completedUserId) return null;

  const [company, employee] = await Promise.all([
    getCompanySettings(),
    prisma.user.findUnique({
      where: { id: invite.completedUserId },
      include: { profile: true },
    }),
  ]);
  if (!employee) return null;

  const assignment = await prisma.assignment.findFirst({
    where: { employeeId: employee.id },
    orderBy: { startDate: "desc" },
    include: { client: true },
  });

  return {
    companyName: company.name,
    companyAddress: company.payslipAddress,
    signatureUrl: company.signatureUrl,
    contractorName: employee.name,
    contractorAddress: employee.profile?.homeAddress ?? null,
    endClientName: assignment?.client.name ?? null,
    endClientAddress: assignment?.client.address ?? null,
    projectName: assignment?.projectName ?? null,
    agreementDate: invite.confirmedAt,
    engagementStart: invite.engagementStart ?? invite.confirmedAt,
    engagementEnd: invite.engagementEnd,
    serviceFee:
      employee.profile?.salaryPhp != null
        ? { amount: Number(employee.profile.salaryPhp), currency: "PHP" }
        : null,
    sowNotes: invite.sowNotes,
  };
}

/**
 * Unsaved draft of a contract that would be issued — for previewing terms
 * before clicking Issue. Mirrors what issueContractsAction would store.
 */
export async function getDraftContractData(draft: {
  employeeId: string;
  clientId: string | null;
  start: Date;
  end: Date | null;
  agreementDate: Date;
  serviceFeeUsd: number | null;
  previousContractId: string | null;
  sowNotes?: string | null;
}): Promise<ContractData | null> {
  const [company, employee, client, previous] = await Promise.all([
    getCompanySettings(),
    prisma.user.findUnique({
      where: { id: draft.employeeId },
      include: { profile: { select: { homeAddress: true } } },
    }),
    draft.clientId
      ? prisma.client.findUnique({ where: { id: draft.clientId } })
      : null,
    draft.previousContractId
      ? prisma.employeeContract.findFirst({
          where: { id: draft.previousContractId, employeeId: draft.employeeId },
          select: { sowNotes: true },
        })
      : null,
  ]);
  if (!employee) return null;

  return {
    companyName: company.name,
    companyAddress: company.payslipAddress,
    signatureUrl: company.signatureUrl,
    contractorName: employee.name,
    contractorAddress: employee.profile?.homeAddress ?? null,
    endClientName: client?.name ?? null,
    endClientAddress: client?.address ?? null,
    projectName: null,
    agreementDate: draft.agreementDate,
    engagementStart: draft.start,
    engagementEnd: draft.end,
    serviceFee:
      draft.serviceFeeUsd != null
        ? { amount: draft.serviceFeeUsd, currency: "USD" }
        : null,
    sowNotes: draft.sowNotes ?? previous?.sowNotes ?? null,
  };
}

/**
 * Render data for a contract issued from /admin/contracts (source
 * GENERATED). Terms come from the contract row itself, not the live
 * profile, so the document stays what was issued.
 */
export async function getIssuedContractData(
  contractId: string
): Promise<ContractData | null> {
  const [company, contract] = await Promise.all([
    getCompanySettings(),
    prisma.employeeContract.findUnique({
      where: { id: contractId },
      include: { employee: true, client: true },
    }),
  ]);
  if (!contract || contract.source !== "GENERATED") return null;
  if (!contract.contractStart) return null;

  return {
    companyName: company.name,
    companyAddress: company.payslipAddress,
    signatureUrl: company.signatureUrl,
    contractorName: contract.contractorName ?? contract.employee.name,
    contractorAddress: contract.contractorAddress,
    endClientName: contract.client?.name ?? null,
    endClientAddress: contract.client?.address ?? null,
    projectName: null,
    agreementDate: contract.agreementDate ?? contract.uploadedAt,
    engagementStart: contract.contractStart,
    engagementEnd: contract.contractEnd,
    serviceFee:
      contract.serviceFeeUsd != null
        ? { amount: Number(contract.serviceFeeUsd), currency: "USD" }
        : null,
    sowNotes: contract.sowNotes,
  };
}
