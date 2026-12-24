import nodemailer from "nodemailer";
import fs from "node:fs";

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be configured`);
  return value;
};

export const validateEmailConfig = () => {
  const port = Number(required("SMTP_PORT"));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid TCP port");
  }
  required("SMTP_HOST");
  required("SMTP_USER");
  required("SMTP_PASS");
  required("EMAIL_FROM");
  return port;
};

let transporter;
const smtpTlsOptions = () => {
  const certificatePath = process.env.SMTP_TLS_CA_PATH;
  if (!certificatePath) return { rejectUnauthorized: true };
  try {
    return {
      rejectUnauthorized: true,
      ca: fs.readFileSync(certificatePath, "utf8"),
    };
  } catch {
    throw new Error("SMTP_TLS_CA_PATH could not be read");
  }
};
const getTransporter = () => {
  if (transporter) return transporter;
  const port = validateEmailConfig();
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
    requireTLS: port === 587,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    tls: smtpTlsOptions(),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return transporter;
};

const appName = () => process.env.APP_NAME || "New Year";
const button = (url, label) =>
  `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:28px auto"><tr><td align="center" bgcolor="#c62828" style="border-radius:999px"><a href="${url}" style="display:inline-block;padding:15px 30px;font-family:Arial,sans-serif;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${label} &rarr;</a></td></tr></table>`;
const layout = (title, body) =>
  `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f5f1e8;font-family:Arial,Helvetica,sans-serif;color:#253238">
    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background:#f5f1e8">
      <tr><td align="center" style="padding:32px 16px">
        <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden">
          <tr><td align="center" style="padding:30px 32px 26px;background:#0b4f3e;color:#ffffff">
            <div style="font-size:25px;line-height:1;letter-spacing:4px;color:#f8ce6b">&#10022; &#10022; &#10022;</div>
            <div style="margin-top:14px;font-size:30px;line-height:34px;font-weight:700;letter-spacing:.5px">${appName()}</div>
            <div style="margin-top:7px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#f8ce6b">A bright new beginning</div>
          </td></tr>
          <tr><td style="height:6px;background:#c62828;font-size:0;line-height:0">&nbsp;</td></tr>
          <tr><td style="padding:38px 38px 26px">
            <h1 style="margin:0 0 18px;font-size:28px;line-height:35px;color:#0b4f3e">${title}</h1>
            ${body}
          </td></tr>
          <tr><td style="padding:24px 38px 30px;border-top:1px solid #eee6d7;background:#fffcf6">
            <p style="margin:0;font-size:12px;line-height:18px;color:#69757a">For your security, do not forward this email or share its link with anyone.</p>
            <p style="margin:12px 0 0;font-size:12px;line-height:18px;color:#69757a">&copy; ${new Date().getFullYear()} ${appName()}. Wishing you a wonderful year ahead.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

export const passwordResetMessage = ({ to, resetUrl }) => ({
  to,
  subject: `${appName()} password reset`,
  text: `A password reset was requested for your ${appName()} account. Reset it within 15 minutes: ${resetUrl}\n\nIf you did not request this, ignore this email.`,
  html: layout(
    "Reset your password",
    `<p style="margin:0;font-size:16px;line-height:25px">We received a request to reset the password for your ${appName()} account.</p>${button(resetUrl, "Reset password")}<p style="margin:0;font-size:14px;line-height:22px;color:#59676c">This secure link expires in <strong style="color:#0b4f3e">15 minutes</strong>.</p><p style="margin:22px 0 0;font-size:14px;line-height:22px;color:#59676c">Didn't request a reset? You can safely ignore this email.</p><p style="margin:22px 0 0;font-size:12px;line-height:18px;color:#7b8588;word-break:break-all">Having trouble with the button? Copy this link:<br/><a href="${resetUrl}" style="color:#b71c1c">${resetUrl}</a></p>`,
  ),
});

export const verificationMessage = ({ to, verificationUrl }) => ({
  to,
  subject: `Verify your ${appName()} email`,
  text: `Welcome to ${appName()}. Verify your email within 24 hours: ${verificationUrl}\n\nIf you did not create this account, ignore this email.`,
  html: layout(
    "Welcome to the celebration!",
    `<p style="margin:0;font-size:16px;line-height:25px">Thanks for joining ${appName()}. Confirm your email address to finish creating your account and start the year with us.</p>${button(verificationUrl, "Verify email")}<p style="margin:0;font-size:14px;line-height:22px;color:#59676c">This secure link expires in <strong style="color:#0b4f3e">24 hours</strong>.</p><p style="margin:22px 0 0;font-size:14px;line-height:22px;color:#59676c">Didn't create an account? You can safely ignore this email.</p><p style="margin:22px 0 0;font-size:12px;line-height:18px;color:#7b8588;word-break:break-all">Having trouble with the button? Copy this link:<br/><a href="${verificationUrl}" style="color:#b71c1c">${verificationUrl}</a></p>`,
  ),
});

export const sendEmail = async (message) => {
  const result = await getTransporter().sendMail({
    from: required("EMAIL_FROM"),
    ...message,
  });
  return result.messageId;
};

export const sendPasswordResetEmail = (payload) =>
  sendEmail(passwordResetMessage(payload));
export const sendEmailVerificationEmail = (payload) =>
  sendEmail(verificationMessage(payload));
export const verifySmtpConnection = () => getTransporter().verify();
