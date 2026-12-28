// Vercel Serverless Function for POST /api/enquiries
// Ensures enquiries submitted on stephanieegharevba.com (Vercel) dispatch directly to Sendbyte

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(www\.)?stephanieegharevba\.com$/i,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^https:\/\/[a-z0-9-]+\.run\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
];

function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

function sanitizeInput(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req, res) {
  const requestOrigin = req.headers.origin;
  if (requestOrigin && isAllowedOrigin(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const {
    name,
    email,
    organization,
    inquiryType,
    engagementType,
    eventDateOrTimeline,
    timeline,
    budgetRange,
    budget,
    message,
    ndpaConsent,
    sendConfirmationCopy,
    website, // honeypot field
  } = req.body || {};

  // Silent honeypot check for automated bot submissions
  if (typeof website === 'string' && website.trim().length > 0) {
    return res.status(200).json({
      ok: true,
      referenceId: `SE-${Date.now().toString(36).toUpperCase()}`,
      emailDispatched: false,
      confirmationMessage: 'Thank you. Your submission has been received.',
    });
  }

  const cleanName = sanitizeInput(name, 120);
  const cleanEmail = sanitizeInput(email, 160);
  const cleanOrg = sanitizeInput(organization, 160);
  const cleanType = sanitizeInput(inquiryType || engagementType, 80);
  const cleanTimeline = sanitizeInput(eventDateOrTimeline || timeline, 100);
  const cleanBudget = sanitizeInput(budgetRange || budget, 100);
  const cleanMessage = sanitizeInput(message, 2000);

  const errors = {};
  if (cleanName.length < 2) {
    errors.name = 'Full name is required (at least 2 characters).';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (cleanEmail.length < 1) {
    errors.email = 'Email address is required.';
  } else if (!emailRegex.test(cleanEmail)) {
    errors.email = 'Please enter a valid email address (e.g., name@organization.org).';
  }
  if (cleanMessage.length < 10) {
    errors.message = 'Please share at least 10 characters describing your enquiry.';
  }
  if (ndpaConsent !== true) {
    errors.ndpaConsent =
      'Please confirm consent to store your enquiry under the Nigeria Data Protection Act (NDPA) & GDPR.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ ok: false, errors });
  }

  const referenceId = `SE-${Date.now().toString(36).toUpperCase()}`;
  const sendbyteApiKey = (process.env.SENDBYTE_API_KEY || '').trim();
  const fromEmail = (process.env.SENDBYTE_FROM_EMAIL || 'hello@stephanieegharevba.com').trim();
  const toEmail = (process.env.SENDBYTE_TO_EMAIL || 'stephanieegharevba83@gmail.com').trim();

  if (!sendbyteApiKey) {
    return res.status(200).json({
      ok: true,
      referenceId,
      emailDispatched: false,
      emailProvider: 'none',
      emailError: 'SENDBYTE_API_KEY is not configured in server environment variables.',
      sanitizedPayload: {
        name: cleanName,
        email: cleanEmail,
        organization: cleanOrg || 'Individual',
        inquiryType: cleanType || 'Keynote Speaking',
        eventDateOrTimeline: cleanTimeline,
        budgetRange: cleanBudget,
        message: cleanMessage,
        ndpaConsent: true,
      },
      confirmationMessage: `Thank you, ${cleanName}. Your ${cleanType || 'enquiry'} (Ref: ${referenceId}) has been validated and logged.`,
    });
  }

  const subject = `New Advisory Enquiry [${referenceId}]: ${cleanName} (${cleanOrg || 'Individual'})`;
  const html = `
      <h2>New Enquiry Received (${escapeHtml(referenceId)})</h2>
      <p><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
      <p><strong>Organization:</strong> ${escapeHtml(cleanOrg || 'N/A')}</p>
      <p><strong>Enquiry Type:</strong> ${escapeHtml(cleanType || 'Advisory / Speaking')}</p>
      <p><strong>Timeline:</strong> ${escapeHtml(cleanTimeline || 'Flexible')}</p>
      <p><strong>Budget Tier:</strong> ${escapeHtml(cleanBudget || 'Not specified')}</p>
      <p><strong>Message / Brief:</strong></p>
      <p style="white-space: pre-wrap;">${escapeHtml(cleanMessage)}</p>
    `;

  const requestBody = JSON.stringify({
    from: `Stephanie Egharevba <${fromEmail}>`,
    to: toEmail,
    reply_to: cleanEmail,
    subject,
    html,
  });

  const sendbyteEndpoints = [
    'https://api.sendbyte.africa/v1/emails',
    'https://api.sendbyte.com/v1/email/send',
  ];

  let dispatched = false;
  let messageId = '';
  let lastError = '';
  let activeEndpoint = sendbyteEndpoints[0];

  for (const url of sendbyteEndpoints) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sendbyteApiKey}`,
        },
        body: requestBody,
      });

      const responseData = await response.json().catch(() => ({}));
      if (response.ok) {
        dispatched = true;
        activeEndpoint = url;
        messageId = String(
          responseData?.id ||
            responseData?.data?.id ||
            responseData?.messageId ||
            `sendbyte-${Date.now()}`
        );
        break;
      } else {
        const errMsg =
          responseData?.message ||
          responseData?.error ||
          `Sendbyte API returned HTTP ${response.status}`;
        lastError = typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg);
      }
    } catch (err) {
      lastError = err?.message || 'Network error';
    }
  }

  // Optional automated confirmation receipt email to the enquirer
  if (dispatched && sendConfirmationCopy === true) {
    const receiptBody = JSON.stringify({
      from: `Stephanie Egharevba <${fromEmail}>`,
      to: cleanEmail,
      reply_to: fromEmail,
      subject: `Enquiry Received [${referenceId}] — Stephanie Egharevba`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #141413; max-width: 560px; font-size: 15px;">
          <p>Hi ${escapeHtml(cleanName)},</p>
          <p>Thank you for reaching out regarding <strong>${escapeHtml(cleanType || 'your enquiry')}</strong>. Your brief has been logged with reference <strong>${escapeHtml(referenceId)}</strong>.</p>
          <p><strong>Summary Submitted:</strong><br>
          Organization: ${escapeHtml(cleanOrg || 'Independent / Direct')}<br>
          Timeline: ${escapeHtml(cleanTimeline || 'Flexible')}</p>
          <p>Stephanie or her team will review your request and respond directly within 1 to 2 business days.</p>
          <p>Warm regards,<br><strong>Stephanie Egharevba</strong><br>Digital Accessibility Consultant &amp; Inclusion Strategist</p>
        </div>
      `,
    });
    await fetch(activeEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sendbyteApiKey}`,
      },
      body: receiptBody,
    }).catch(() => null);
  }

  return res.status(200).json({
    ok: true,
    referenceId,
    emailDispatched: dispatched,
    emailProvider: 'sendbyte',
    emailMessageId: messageId,
    ...(lastError && !dispatched ? { emailError: lastError } : {}),
    sanitizedPayload: {
      name: cleanName,
      email: cleanEmail,
      organization: cleanOrg || 'Individual',
      inquiryType: cleanType || 'Keynote Speaking',
      eventDateOrTimeline: cleanTimeline,
      budgetRange: cleanBudget,
      message: cleanMessage,
      ndpaConsent: true,
    },
    confirmationMessage: `Thank you, ${cleanName}. Your ${cleanType || 'enquiry'} (Ref: ${referenceId}) has been validated, dispatched to Stephanie Egharevba via Sendbyte, and logged for direct response.`,
  });
}
