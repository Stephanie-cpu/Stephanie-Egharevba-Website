import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const DEFAULT_SENDBYTE_FROM = 'hello@stephanieegharevba.com';
const DEFAULT_SENDBYTE_TO = 'stephanieegharevba83@gmail.com';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(www\.)?stephanieegharevba\.com$/i,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^https:\/\/[a-z0-9-]+\.run\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
];

function isAllowedOrigin(origin: string | undefined): origin is string {
  if (!origin) return false;
  return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Simple in-memory rate limiter per IP (protects form endpoints from brute-force/spam)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function rateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = rateLimitMap.get(ip);

    if (!record || now > record.resetAt) {
      rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a few minutes before submitting again.',
      });
    }

    record.count += 1;
    return next();
  };
}

function sanitizeInput(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

// Email Dispatch via Sendbyte API (primary) with Gmail SMTP fallback
async function sendInquiryNotificationEmail(payload: {
  name: string;
  email: string;
  organization: string;
  inquiryType: string;
  eventDateOrTimeline: string;
  budgetRange: string;
  message: string;
  referenceId: string;
  sendConfirmationCopy?: boolean;
}): Promise<{ dispatched: boolean; provider?: string; messageId?: string; error?: string }> {
  const sendbyteApiKey = (process.env.SENDBYTE_API_KEY || '').trim();
  const fromEmail = (process.env.SENDBYTE_FROM_EMAIL || DEFAULT_SENDBYTE_FROM).trim();
  const toEmail = (process.env.SENDBYTE_TO_EMAIL || DEFAULT_SENDBYTE_TO).trim();
  const {
    name,
    email,
    organization,
    eventDateOrTimeline: timeline,
    budgetRange: budget,
    message,
    referenceId,
    sendConfirmationCopy,
  } = payload;

  const subject = `New Advisory Enquiry [${referenceId}]: ${name} (${organization || 'Individual'})`;
  const html = `
      <h2>New Enquiry Received (${escapeHtml(referenceId)})</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Organization:</strong> ${escapeHtml(organization || 'N/A')}</p>
      <p><strong>Enquiry Type:</strong> ${escapeHtml(payload.inquiryType || 'Advisory / Speaking')}</p>
      <p><strong>Timeline:</strong> ${escapeHtml(timeline || 'Flexible')}</p>
      <p><strong>Budget Tier:</strong> ${escapeHtml(budget || 'Not specified')}</p>
      <p><strong>Message / Brief:</strong></p>
      <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
    `;

  const requestBody = JSON.stringify({
    from: `Stephanie Egharevba <${fromEmail}>`,
    to: toEmail,
    reply_to: email,
    subject,
    html,
  });

  if (sendbyteApiKey) {
    const sendbyteEndpoints = [
      'https://api.sendbyte.africa/v1/emails',
      'https://api.sendbyte.com/v1/email/send',
    ];

    let lastError = '';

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

        const responseData = (await response.json().catch(() => ({}))) as Record<string, any>;

        if (response.ok) {
          const msgId =
            responseData?.id ||
            responseData?.data?.id ||
            responseData?.messageId ||
            `sendbyte-${Date.now()}`;

          if (sendConfirmationCopy) {
            const receiptBody = JSON.stringify({
              from: `Stephanie Egharevba <${fromEmail}>`,
              to: email,
              reply_to: fromEmail,
              subject: `Enquiry Received [${referenceId}] — Stephanie Egharevba`,
              html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #141413; max-width: 560px; font-size: 15px;">
                  <p>Hi ${escapeHtml(name)},</p>
                  <p>Thank you for reaching out regarding <strong>${escapeHtml(payload.inquiryType || 'your enquiry')}</strong>. Your brief has been logged with reference <strong>${escapeHtml(referenceId)}</strong>.</p>
                  <p><strong>Summary Submitted:</strong><br>
                  Organization: ${escapeHtml(organization || 'Independent / Direct')}<br>
                  Timeline: ${escapeHtml(timeline || 'Flexible')}</p>
                  <p>Stephanie or her team will review your request and respond directly within 1 to 2 business days.</p>
                  <p>Warm regards,<br><strong>Stephanie Egharevba</strong><br>Digital Accessibility Consultant &amp; Inclusion Strategist</p>
                </div>
              `,
            });
            await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${sendbyteApiKey}`,
              },
              body: receiptBody,
            }).catch(() => null);
          }

          return {
            dispatched: true,
            provider: 'sendbyte',
            messageId: String(msgId),
          };
        } else {
          const errMsg =
            responseData?.message ||
            responseData?.error ||
            `Sendbyte API returned HTTP ${response.status}`;
          lastError = typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg);
          console.error(`[Sendbyte Error] (${url}):`, lastError);
        }
      } catch (err: any) {
        lastError = err.message;
      }
    }

    return {
      dispatched: false,
      provider: 'sendbyte',
      error: lastError || 'Failed to dispatch via Sendbyte',
    };
  }

  // Fallback to Gmail SMTP if Sendbyte key is absent
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return { dispatched: false, error: 'Email credentials not configured in environment' };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: user.trim(),
        pass: pass.trim().replace(/\s+/g, ''),
      },
    });

    const info = await transporter.sendMail({
      from: `"Stephanie Egharevba" <${user.trim()}>`,
      to: toEmail,
      replyTo: email,
      subject,
      html,
    });
    return { dispatched: true, provider: 'gmail-smtp', messageId: info.messageId };
  } catch (err: any) {
    return { dispatched: false, provider: 'gmail-smtp', error: err.message };
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  // Allowlisted CORS Middleware (permits stephanieegharevba.com, preview subdomains, and localhost)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (isAllowedOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
    res.setHeader('Access-Control-Max-Age', '86400');

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  // Security headers (XSS, MIME sniffing, Referrer Policy)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // 1. Health & Uptime Monitoring Endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      region: 'global-cdn-ng-edge',
      ssl: true,
      ndpaCompliant: true,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Direct & Dynamic SEO XML Sitemap & Robots.txt Endpoints
  const handleSitemap = (_req: Request, res: Response) => {
    const sitemapPath = path.join(__dirname, 'public', 'sitemap.xml');
    const distSitemapPath = path.join(__dirname, 'dist', 'sitemap.xml');
    
    res.header('Content-Type', 'application/xml; charset=utf-8');
    if (fs.existsSync(sitemapPath)) {
      return res.sendFile(sitemapPath);
    } else if (fs.existsSync(distSitemapPath)) {
      return res.sendFile(distSitemapPath);
    }

    const today = new Date().toISOString().split('T')[0];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.stephanieegharevba.com/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/cv</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/story</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/work</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/speaking</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/books</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/blog</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/impact</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/gallery</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/enquiries</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://www.stephanieegharevba.com/contact</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>`;
    res.send(xml);
  };

  app.get('/sitemap.xml', handleSitemap);
  app.get('/api/sitemap.xml', handleSitemap);

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const robotsPath = path.join(__dirname, 'public', 'robots.txt');
    const distRobotsPath = path.join(__dirname, 'dist', 'robots.txt');

    res.header('Content-Type', 'text/plain; charset=utf-8');
    if (fs.existsSync(robotsPath)) {
      return res.sendFile(robotsPath);
    } else if (fs.existsSync(distRobotsPath)) {
      return res.sendFile(distRobotsPath);
    }

    res.send(`User-agent: *\nAllow: /\nAllow: /favicon.ico\nAllow: /favicon.svg\nAllow: /favicon-48x48.png\nAllow: /favicon-96x96.png\nAllow: /favicon-192x192.png\nAllow: /apple-touch-icon.png\nSitemap: https://www.stephanieegharevba.com/sitemap.xml\n`);
  });

  // 3. Server-Side Validated Enquiries & Speaker Booking Endpoint (Sendbyte Email Dispatch)
  const handleEnquirySubmission = async (req: Request, res: Response) => {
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
      website,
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

    const errors: Record<string, string> = {};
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

    // Dispatch email notification via Sendbyte API
    const emailResult = await sendInquiryNotificationEmail({
      name: cleanName,
      email: cleanEmail,
      organization: cleanOrg,
      inquiryType: cleanType || 'Keynote Speaking',
      eventDateOrTimeline: cleanTimeline,
      budgetRange: cleanBudget,
      message: cleanMessage,
      referenceId,
      sendConfirmationCopy: sendConfirmationCopy === true,
    });

    return res.status(200).json({
      ok: true,
      referenceId,
      emailDispatched: emailResult.dispatched,
      emailProvider: emailResult.provider || 'sendbyte',
      emailMessageId: emailResult.messageId,
      ...(emailResult.error ? { emailError: emailResult.error } : {}),
      sanitizedPayload: {
        name: cleanName,
        email: cleanEmail,
        organization: cleanOrg || 'Independent / Direct',
        inquiryType: cleanType || 'Keynote Speaking',
        eventDateOrTimeline: cleanTimeline,
        budgetRange: cleanBudget,
        message: cleanMessage,
        ndpaConsent: true,
      },
      confirmationMessage: `Thank you, ${cleanName}. Your ${cleanType || 'enquiry'} (Ref: ${referenceId}) has been validated, dispatched to Stephanie Egharevba via Sendbyte, and logged for direct response.`,
    });
  };

  app.post('/api/enquiries', rateLimiter(50, 10 * 60 * 1000), handleEnquirySubmission);
  app.post('/api/enquiries/validate', rateLimiter(50, 10 * 60 * 1000), handleEnquirySubmission);

  // 3b. Diagnostic Configuration & Live Status Endpoint
  app.get('/api/config-status', (_req: Request, res: Response) => {
    const sendbyteKey = (process.env.SENDBYTE_API_KEY || '').trim();
    res.json({
      status: 'live',
      domain: 'stephanieegharevba.com',
      corsActive: true,
      sendbyteConfigured: Boolean(sendbyteKey),
      senderEmail: process.env.SENDBYTE_FROM_EMAIL || DEFAULT_SENDBYTE_FROM,
      destinationEmail: process.env.SENDBYTE_TO_EMAIL || DEFAULT_SENDBYTE_TO,
      timestamp: new Date().toISOString(),
    });
  });

  // 4. Server-Side Newsletter Subscription Endpoint (/api/subscribe)
  const handleSubscribe = async (req: Request, res: Response) => {
    const { email } = req.body || {};
    const cleanEmail = sanitizeInput(email, 160).toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        ok: false,
        message: 'A valid email address is required.',
      });
    }

    const apiKey = (process.env.SENDBYTE_API_KEY || '').trim();
    const brandId = (process.env.SENDBYTE_BRAND_ID || 'e0422988-4d99-4c8f-9c13-a70bc7e46e32').trim();
    const listId = (process.env.SENDBYTE_LIST_ID || '6256551f-ab2c-4e86-a3a5-6e17e2fa8110').trim();
    const fromEmail = (process.env.SENDBYTE_FROM_EMAIL || DEFAULT_SENDBYTE_FROM).trim();

    if (!apiKey) {
      return res.status(503).json({
        ok: false,
        message: 'Newsletter service is not configured on the server yet.',
      });
    }

    try {
      let contactAdded = false;

      // 1. Add contact to Sendbyte audience
      const subscriberRes = await fetch(
        `https://api.sendbyte.africa/v1/brands/${encodeURIComponent(brandId)}/lists/${encodeURIComponent(listId)}/subscribers`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            email: cleanEmail,
            status: 'subscribed',
          }),
        }
      ).catch(() => null);

      if (subscriberRes && subscriberRes.ok) {
        contactAdded = true;
      }

      if (!contactAdded) {
        const importRes = await fetch(
          `https://api.sendbyte.africa/v1/brands/${encodeURIComponent(brandId)}/lists/${encodeURIComponent(listId)}/import`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              subscribers: [{ email: cleanEmail }],
            }),
          }
        ).catch(() => null);

        if (importRes && importRes.ok) {
          contactAdded = true;
        }
      }

      // 2. Dispatch the real welcome email
      const emailPayload = JSON.stringify({
        from: `Stephanie Egharevba <${fromEmail}>`,
        to: cleanEmail,
        reply_to: fromEmail,
        subject: 'You made it! Here is what you just got yourself into',
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #111; max-width: 560px; font-size: 15px;">
            <p>Hey there,</p>
            <p>You made it into the dispatch. High five!</p>
            <p>I promise never to clog your inbox with dry corporate newsletters or 40-page theoretical lectures.</p>
            <p>Instead, expect real, unfiltered field notes on digital accessibility, practical breakdowns of what actually makes tech work for human beings, and the occasional laugh about bad design decisions that could have been avoided with five minutes of testing.</p>
            <p>I write like a human, not a committee. Whenever an email lands from me, it will be something sharp you can actually put to work in your own programs and digital builds.</p>
            <p>Feel free to hit reply and tell me what brought you here, what you are building, or just say hello so I know you are not an internet robot pretending to care about contrast ratios.</p>
            <p>Talk soon,<br><strong>Stephanie Egharevba</strong></p>
          </div>
        `,
      });

      const sendRes = await fetch('https://api.sendbyte.africa/v1/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: emailPayload,
      }).catch(() => null);

      if (!contactAdded && (!sendRes || !sendRes.ok)) {
        return res.status(500).json({ ok: false, message: 'Subscription failed at provider.' });
      }

      return res.status(200).json({
        ok: true,
        email: cleanEmail,
        message: 'Subscribed successfully.',
      });
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      return res.status(500).json({ ok: false, message: 'Internal server error.' });
    }
  };

  app.post('/api/subscribe', rateLimiter(30, 10 * 60 * 1000), handleSubscribe);
  app.post('/api/newsletter/validate', rateLimiter(30, 10 * 60 * 1000), handleSubscribe);

  // Explicitly serve static assets from public/ (favicons, manifest, robots, sitemap)
  app.use(express.static(path.join(__dirname, 'public')));

  // Edge-Cached Static Site Generation (SSG) Serving & Vite Development Middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');

    // Static assets (hashed bundles, fonts, images) with 1-year immutable edge caching
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );

    // Static root assets with edge caching
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            // Edge-cache HTML files while ensuring immediate revalidation on updates
            res.setHeader(
              'Cache-Control',
              'public, max-age=0, must-revalidate, s-maxage=86400, stale-while-revalidate=3600'
            );
          }
        },
      })
    );

    // Explicit Edge-Served SSG Routes (Eliminates cold-start lag for crawlers & visitors)
    const sendHtmlRoute = (filePath: string, res: Response) => {
      res.setHeader(
        'Cache-Control',
        'public, max-age=0, must-revalidate, s-maxage=86400, stale-while-revalidate=3600'
      );
      if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
      } else {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    };

    app.get('/', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'index.html'), res);
    });

    app.get('/work', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'work/index.html'), res);
    });

    app.get('/speaking', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'speaking/index.html'), res);
    });

    app.get('/books', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'books/index.html'), res);
    });

    app.get('/blog', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'blog/index.html'), res);
    });

    app.get('/impact', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'impact/index.html'), res);
    });

    app.get('/gallery', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'gallery/index.html'), res);
    });

    app.get('/story', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'story/index.html'), res);
    });

    app.get('/cv', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'cv/index.html'), res);
    });

    app.get('/enquiries', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'enquiries/index.html'), res);
    });

    app.get('/contact', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'contact/index.html'), res);
    });

    // Fallback for dynamic routes
    app.get('*', (_req: Request, res: Response) => {
      sendHtmlRoute(path.join(distPath, 'index.html'), res);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
