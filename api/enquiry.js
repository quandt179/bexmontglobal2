export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing RESEND_API_KEY' });
  }

  try {
    const data = req.body || {};
    const subject = data.subject || 'New website enquiry – Bexmont Global';

    const rows = Object.entries(data)
      .filter(([key, val]) => key !== 'subject' && val !== undefined && String(val).trim() !== '')
      .map(([key, val]) => {
        const label = key.replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        const safeVal = String(val)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br>');
        return `<tr><td style="padding:8px 12px;font-weight:600;border-bottom:1px solid #e5e7eb;vertical-align:top;">${label}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${safeVal}</td></tr>`;
      })
      .join('');

    const html = `
      <div style="font-family:Arial,sans-serif;color:#0E1E2B;">
        <h2 style="margin:0 0 12px;">${subject}</h2>
        <table style="border-collapse:collapse;width:100%;max-width:600px;font-size:14px;">
          ${rows}
        </table>
      </div>
    `;

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Bexmont Global Website <noreply@send.bexmontglobal.com>',
        to: ['info@bexmontglobal.com'],
        reply_to: data.email || undefined,
        subject,
        html,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: result.message || 'Resend error' });
    }

    return res.status(200).json({ ok: true, id: result.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
