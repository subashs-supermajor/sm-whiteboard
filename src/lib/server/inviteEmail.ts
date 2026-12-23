/**
 * Board invitation emails sent by the app itself through Resend
 * (https://resend.com), so they can carry the inviter's own message and a
 * direct link to the board. Needs in .env.local:
 *   RESEND_API_KEY=re_...
 *   EMAIL_FROM="SM Whiteboard <no-reply@your-domain>"   (a domain verified in Resend)
 * Without them the caller falls back to Supabase's sign-in emails.
 */

export function appEmailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function sendBoardInviteEmail(opts: {
  to: string
  inviterName: string
  inviterEmail?: string | null
  boardTitle: string
  boardUrl: string
  message?: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!key || !from) return { ok: false, error: 'Email sending is not set up.' }

  const inviter = escapeHtml(opts.inviterName)
  const board = escapeHtml(opts.boardTitle || 'a board')
  const url = escapeHtml(opts.boardUrl)
  const note = opts.message?.trim()
    ? `<div style="margin:20px 0;padding:14px 16px;background:#f6f7f9;border-left:3px solid #f4511e;border-radius:4px;color:#374151;font-size:14px;line-height:1.55;white-space:pre-wrap">${escapeHtml(opts.message.trim())}</div>`
    : ''
  const html = `<!doctype html><html><body style="margin:0;background:#f3f4f6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:32px auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e5e7eb">
  <div style="font-size:15px;font-weight:700;color:#111827;margin-bottom:24px">SM Whiteboard</div>
  <h1 style="font-size:20px;line-height:1.35;color:#111827;margin:0 0 8px">${inviter} invited you to edit “${board}”</h1>
  <p style="font-size:14px;color:#6b7280;margin:0;line-height:1.55">You can add, move and change cards on this board.</p>
  ${note}
  <a href="${url}" style="display:inline-block;margin-top:${note ? '4' : '24'}px;background:#f4511e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:8px">Open the board</a>
  <p style="font-size:12px;color:#9ca3af;margin:24px 0 0;line-height:1.5">If you don't have an account yet, you can create a free one after clicking the button.<br>Or paste this link into your browser: <span style="color:#6b7280;word-break:break-all">${url}</span></p>
</div></body></html>`
  const text = `${opts.inviterName} invited you to edit "${opts.boardTitle}" on SM Whiteboard.\n\n${
    opts.message?.trim() ? `${opts.message.trim()}\n\n` : ''
  }Open the board: ${opts.boardUrl}`

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: `${opts.inviterName} invited you to edit “${opts.boardTitle}”`,
        html,
        text,
        ...(opts.inviterEmail ? { reply_to: opts.inviterEmail } : {}),
      }),
    })
    if (res.ok) return { ok: true }
    const data = (await res.json().catch(() => ({}))) as { message?: string }
    return { ok: false, error: data.message || `Email service error (${res.status})` }
  } catch {
    return { ok: false, error: 'Could not reach the email service.' }
  }
}
