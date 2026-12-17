import "server-only";

export type BuiltEmail = { subject: string; text: string; html: string };

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shell(
  bodyHtml: string,
  companyName: string,
  footer = `This is an automated message from ${esc(companyName)} HR. Please do not reply to this email.`
): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f5f7;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:10px;overflow:hidden;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
            <tr>
              <td style="background:#1f52ad;color:#ffffff;padding:18px 28px;font-size:16px;font-weight:600;">
                ${esc(companyName)}
              </td>
            </tr>
            <tr>
              <td style="padding:28px;color:#1f2937;font-size:14px;line-height:1.6;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;color:#6b7280;font-size:12px;border-top:1px solid #e5e7eb;">
                ${footer}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function button(url: string, label: string): string {
  return `<p style="margin:24px 0;">
    <a href="${esc(url)}" style="background:#1f52ad;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:600;display:inline-block;">${esc(
      label
    )}</a>
  </p>`;
}

export function inviteEmail(opts: {
  companyName: string;
  loginUrl: string;
  recipientName: string;
  username: string;
  /** Present only when the account still has the default password. */
  password?: string;
  /** What the portal is for, completing "... portal, where you can". */
  purpose?: string;
}): BuiltEmail {
  const {
    companyName,
    loginUrl,
    recipientName,
    username,
    password,
    purpose = "clock in and out, view your payslips, and keep your profile up to date",
  } = opts;
  const first = recipientName.split(" ")[0] || recipientName;
  const subject = `Your ${companyName} account is ready`;

  const credsText = password
    ? `Username: ${username}\nTemporary password: ${password}\n\nYou will be asked to set a new password the first time you sign in.`
    : `Username: ${username}\n\nUse the password you set previously. If you have forgotten it, contact HR.`;

  const text = `Hi ${first},

An account has been created for you on the ${companyName} HR portal, where you can ${purpose}.

${credsText}

Sign in here: ${loginUrl}

- ${companyName} HR`;

  const credsHtml = password
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;border-collapse:collapse;">
         <tr><td style="padding:6px 14px;background:#f3f4f6;border:1px solid #e5e7eb;">Username</td><td style="padding:6px 14px;border:1px solid #e5e7eb;font-family:monospace;"><strong>${esc(
           username
         )}</strong></td></tr>
         <tr><td style="padding:6px 14px;background:#f3f4f6;border:1px solid #e5e7eb;">Temporary password</td><td style="padding:6px 14px;border:1px solid #e5e7eb;font-family:monospace;"><strong>${esc(
           password
         )}</strong></td></tr>
       </table>
       <p style="margin:8px 0 0;color:#6b7280;font-size:13px;">You will be asked to set a new password the first time you sign in.</p>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;border-collapse:collapse;">
         <tr><td style="padding:6px 14px;background:#f3f4f6;border:1px solid #e5e7eb;">Username</td><td style="padding:6px 14px;border:1px solid #e5e7eb;font-family:monospace;"><strong>${esc(
           username
         )}</strong></td></tr>
       </table>
       <p style="margin:8px 0 0;color:#6b7280;font-size:13px;">Use the password you set previously. If you have forgotten it, contact HR.</p>`;

  const html = shell(
    `<p style="margin:0 0 12px;">Hi ${esc(first)},</p>
     <p style="margin:0 0 12px;">An account has been created for you on the ${esc(
       companyName
     )} HR portal, where you can ${esc(purpose)}.</p>
     ${credsHtml}
     ${button(loginUrl, "Sign in to the HR portal")}
     <p style="margin:0;color:#6b7280;font-size:13px;">Or paste this link into your browser:<br><a href="${esc(
       loginUrl
     )}" style="color:#1f52ad;">${esc(loginUrl)}</a></p>`,
    companyName
  );

  return { subject, text, html };
}

export function payslipReadyEmail(opts: {
  companyName: string;
  loginUrl: string;
  recipientName: string;
  periodLabel: string;
}): BuiltEmail {
  const { companyName, loginUrl, recipientName, periodLabel } = opts;
  const first = recipientName.split(" ")[0] || recipientName;
  const subject = `Your payslip for ${periodLabel} is ready`;

  const text = `Hi ${first},

Your payslip for the pay period ${periodLabel} is now available on the ${companyName} HR portal.

Sign in to view and download it: ${loginUrl}

- ${companyName} HR`;

  const html = shell(
    `<p style="margin:0 0 12px;">Hi ${esc(first)},</p>
     <p style="margin:0 0 12px;">Your payslip for the pay period <strong>${esc(
       periodLabel
     )}</strong> is now available on the ${esc(
       companyName
     )} HR portal.</p>
     ${button(loginUrl, "View my payslip")}
     <p style="margin:0;color:#6b7280;font-size:13px;">Or paste this link into your browser:<br><a href="${esc(
       loginUrl
     )}" style="color:#1f52ad;">${esc(loginUrl)}</a></p>`,
    companyName
  );

  return { subject, text, html };
}

export function onboardingInviteEmail(opts: {
  companyName: string;
  formUrl: string;
}): BuiltEmail {
  const { companyName, formUrl } = opts;
  const subject = "Congratulations! Next steps with CuraLink";

  const text = `Hi!

Congratulations!

We're pleased to let you know that you have successfully passed your interview and are being considered for a position with CuraLink. We appreciate the time and effort you invested throughout the interview process, and we're excited about the possibility of having you join our team.

As the next step, please complete the onboarding information form through the link below:

${formUrl}

Please make sure to provide accurate and complete information, as this will help us proceed with the next steps of your application and onboarding.

Once again, congratulations, and we look forward to potentially welcoming you to the CuraLink team!

Best regards,
Poch Olanday
CuraLink`;

  const html = shell(
    `<p style="margin:0 0 12px;">Hi!</p>
     <p style="margin:0 0 12px;"><strong>Congratulations!</strong></p>
     <p style="margin:0 0 12px;">We&rsquo;re pleased to let you know that you have successfully passed your interview and are being considered for a position with CuraLink. We appreciate the time and effort you invested throughout the interview process, and we&rsquo;re excited about the possibility of having you join our team.</p>
     <p style="margin:0 0 12px;">As the next step, please complete the onboarding information form through the link below:</p>
     ${button(formUrl, "Complete onboarding form")}
     <p style="margin:0 0 12px;color:#6b7280;font-size:13px;">Or paste this link into your browser:<br><a href="${esc(
       formUrl
     )}" style="color:#1f52ad;">${esc(formUrl)}</a></p>
     <p style="margin:0 0 12px;">Please make sure to provide accurate and complete information, as this will help us proceed with the next steps of your application and onboarding.</p>
     <p style="margin:0 0 16px;">Once again, congratulations, and we look forward to potentially welcoming you to the CuraLink team!</p>
     <p style="margin:0;">Best regards,<br><strong>Poch Olanday</strong><br>CuraLink</p>`,
    companyName
  );

  return { subject, text, html };
}

export function onboardingSubmittedEmail(opts: {
  companyName: string;
  reviewerName: string;
  employeeName: string;
  employeeEmail: string;
  reviewUrl: string;
}): BuiltEmail {
  const { companyName, reviewerName, employeeName, employeeEmail, reviewUrl } = opts;
  const first = reviewerName.split(" ")[0] || reviewerName;
  const subject = `New sign-up to review: ${employeeName}`;

  const text = `Hi ${first},

${employeeName} (${employeeEmail}) just completed their sign-up form on the
${companyName} HR portal.

Please review it, assign them to a client/project, and set their salary. Once
you confirm, they'll be emailed a contract to sign.

Review it here: ${reviewUrl}

- ${companyName} HR`;

  const html = shell(
    `<p style="margin:0 0 12px;">Hi ${esc(first)},</p>
     <p style="margin:0 0 12px;"><strong>${esc(employeeName)}</strong> (${esc(
       employeeEmail
     )}) just completed their sign-up form on the ${esc(companyName)} HR portal.</p>
     <p style="margin:0 0 12px;">Please review it, assign them to a client/project, and set their salary. Once you confirm, they'll be emailed a contract to sign.</p>
     ${button(reviewUrl, "Review sign-up")}
     <p style="margin:0;color:#6b7280;font-size:13px;">Or paste this link into your browser:<br><a href="${esc(
       reviewUrl
     )}" style="color:#1f52ad;">${esc(reviewUrl)}</a></p>`,
    companyName
  );

  return { subject, text, html };
}

export function onboardingContractEmail(opts: {
  recipientName: string;
  contractUrl: string;
  replyToEmail: string;
}): BuiltEmail {
  const { recipientName, contractUrl, replyToEmail } = opts;
  const first = recipientName.split(" ")[0] || recipientName;
  const subject = "Reminder: please sign your CuraLink contract";

  const text = `Hi ${first},

Just following up on the CuraLink contract we sent previously.

Please take a moment to review and sign your contract using the link below:

${contractUrl}

Once signed, please reply to this email with a scanned or photographed copy of the signed contract in PDF format and send it to ${replyToEmail}.

Once we receive your signed contract, we'll proceed with activating your CuraLink account and sending your login details.

If you've already completed this step, please disregard this reminder.

Thank you, ${first}, and we look forward to having you on board with CuraLink!

Best regards,
Poch Olanday
CuraLink`;

  const html = shell(
    `<p style="margin:0 0 12px;">Hi ${esc(first)},</p>
     <p style="margin:0 0 12px;">Just following up on the CuraLink contract we sent previously.</p>
     <p style="margin:0 0 12px;">Please take a moment to review and sign your contract using the link below:</p>
     ${button(contractUrl, "Review & sign contract")}
     <p style="margin:0 0 12px;color:#6b7280;font-size:13px;">Or paste this link into your browser:<br><a href="${esc(
       contractUrl
     )}" style="color:#1f52ad;">${esc(contractUrl)}</a></p>
     <p style="margin:0 0 12px;">Once signed, please reply to this email with a scanned or photographed copy of the signed contract in PDF format and send it to ${esc(
       replyToEmail
     )}.</p>
     <p style="margin:0 0 12px;">Once we receive your signed contract, we&rsquo;ll proceed with activating your CuraLink account and sending your login details.</p>
     <p style="margin:0 0 16px;color:#6b7280;font-size:13px;">If you&rsquo;ve already completed this step, please disregard this reminder.</p>
     <p style="margin:0 0 16px;">Thank you, ${esc(
       first
     )}, and we look forward to having you on board with CuraLink!</p>
     <p style="margin:0;">Best regards,<br><strong>Poch Olanday</strong><br>CuraLink</p>`,
    "CuraLink"
  );

  return { subject, text, html };
}

/** Issued contract (renewal/amendment) sent to an existing contractor, PDF attached. */
export function issuedContractEmail(opts: {
  companyName: string;
  recipientName: string;
  periodLabel: string;
  replyToEmail: string;
}): BuiltEmail {
  const { companyName, recipientName, periodLabel, replyToEmail } = opts;
  const first = recipientName.split(" ")[0] || recipientName;
  const subject = `Your CuraLink contract for ${periodLabel}`;

  const text = `Hi ${first},

Attached is your Independent Contractor Agreement with ${companyName} for the engagement period ${periodLabel} (PDF).

Please review it, sign it, and reply to this email with a scanned or photographed copy of the signed contract in PDF format, or send it to ${replyToEmail}.

If you have any questions about the contract, just reply to this email.

Thank you, ${first}!

Best regards,
Poch Olanday
CuraLink`;

  const html = shell(
    `<p style="margin:0 0 12px;">Hi ${esc(first)},</p>
     <p style="margin:0 0 12px;">Attached is your Independent Contractor Agreement with ${esc(
       companyName
     )} for the engagement period <strong>${esc(periodLabel)}</strong> (PDF).</p>
     <p style="margin:0 0 12px;">Please review it, sign it, and reply to this email with a scanned or photographed copy of the signed contract in PDF format, or send it to ${esc(
       replyToEmail
     )}.</p>
     <p style="margin:0 0 16px;">If you have any questions about the contract, just reply to this email.</p>
     <p style="margin:0 0 16px;">Thank you, ${esc(first)}!</p>
     <p style="margin:0;">Best regards,<br><strong>Poch Olanday</strong><br>CuraLink</p>`,
    companyName,
    `Sent by ${esc(companyName)} HR. Reply to this email with your signed contract.`
  );

  return { subject, text, html };
}
