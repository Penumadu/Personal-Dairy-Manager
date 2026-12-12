import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';
import { Resend } from 'resend';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, errors: ['Invalid JSON request body'] },
      { status: 400 }
    );
  }

  const { phone, email, title, content } = (body ?? {}) as {
    phone?: unknown;
    email?: unknown;
    title?: unknown;
    content?: unknown;
  };

  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  const cleanTitle = typeof title === 'string' ? title.trim() : 'Untitled Reminder';
  const cleanContent = typeof content === 'string' ? content.trim() : '';

  if (!cleanPhone && !cleanEmail) {
    return NextResponse.json(
      { success: false, errors: ['No phone or email provided'] },
      { status: 400 }
    );
  }

  const errors: string[] = [];

  if (cleanPhone) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!sid || !token || !fromNumber) {
      errors.push('SMS failed: Twilio environment variables are not configured');
    } else {
      try {
        const client = twilio(sid, token);
        await client.messages.create({
          body: `Dairy Reminder: ${cleanTitle}${cleanContent ? `\n\n${cleanContent}` : ''}`,
          from: fromNumber,
          to: cleanPhone,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('Twilio error:', message);
        errors.push(`SMS failed: ${message}`);
      }
    }
  }

  if (cleanEmail) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      errors.push('Email failed: RESEND_API_KEY is not configured');
    } else {
      try {
        const resend = new Resend(apiKey);
        const safeTitle = escapeHtml(cleanTitle);
        const safeContent = escapeHtml(cleanContent).replace(/\n/g, '<br/>');

        await resend.emails.send({
          from: 'Personal Dairy <onboarding@resend.dev>',
          to: cleanEmail,
          subject: `Dairy Reminder: ${cleanTitle}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #181715;">
              <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #b84423; margin: 0 0 8px;">Personal Dairy Reminder</p>
              <h2 style="margin: 0 0 12px; font-size: 20px;">${safeTitle}</h2>
              <p style="margin: 0 0 20px; line-height: 1.6; color: #44403c;">${safeContent || 'No additional details.'}</p>
              <hr style="border: none; border-top: 1px solid #e5dfd5; margin: 20px 0;" />
              <p style="font-size: 12px; color: #78716c; margin: 0;">Sent from your Personal Dairy Manager.</p>
            </div>
          `,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('Resend error:', message);
        errors.push(`Email failed: ${message}`);
      }
    }
  }

  return NextResponse.json(
    {
      success: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    },
    { status: errors.length === 0 ? 200 : 502 }
  );
}
