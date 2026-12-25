import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587', 10),
  secure: parseInt(process.env.EMAIL_PORT || '587', 10) === 465, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10000,
});

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

/**
 * One plain address and nothing else. Commas, semicolons, quotes and brackets are refused because a
 * mail library can read them as a list of several recipients.
 */
export function isEmailAddress(text: string): boolean {
  return text.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9-]+\.)+[a-z0-9-]{2,}$/i.test(text);
}

/** For text from forms and the calendar that goes into the HTML of a mail. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
}

export async function sendEmail({ to, subject, html }: SendEmailOptions) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER, // Sender address
      to: { name: '', address: to }, // an object is never parsed as a list
      subject,
      html,
    });
    return true;
  } catch (error) {
    // The full error can contain the recipient's address.
    console.error('Error sending email:', error instanceof Error && 'code' in error ? error.code : 'unknown');
    return false;
  }
} 