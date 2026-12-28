/**
 * Generates and downloads a standalone, print-ready Speaking Fee & Media Kit One-Pager
 * without using window.open or window.alert (iframe-safe Blob download).
 */
export function downloadSpeakerMediaKitOnePager(options?: {
  bookingCalendarUrl?: string;
  linkedinUrl?: string;
  substackUrl?: string;
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const calendarUrl =
    options?.bookingCalendarUrl || 'https://calendar.app.google/HMDVYAq5z6YdywrE9';
  const linkedinUrl =
    options?.linkedinUrl || 'https://www.linkedin.com/in/egharevbastephanie';
  const substackUrl = options?.substackUrl || 'https://substack.com/@theunbiasproject';

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Stephanie Egharevba — 2026 Speaker &amp; Media Kit One-Pager</title>
  <style>
    :root {
      --bg: #FAF9F6;
      --ink: #141413;
      --muted: #575652;
      --border: #E6E4DD;
      --card: #FFFFFF;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px 20px;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    .sheet {
      max-width: 880px;
      margin: 0 auto;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 36px 40px;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      border-bottom: 2px solid var(--ink);
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    h1 {
      margin: 6px 0 4px;
      font-size: 28px;
      line-height: 1.15;
      letter-spacing: -0.02em;
    }
    .subtitle {
      font-size: 14px;
      color: var(--muted);
      margin: 0;
    }
    .contact-chip {
      text-align: right;
      font-size: 12px;
      color: var(--ink);
    }
    .contact-chip a {
      color: var(--ink);
      font-weight: 600;
      text-decoration: underline;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      margin-bottom: 24px;
    }
    @media (max-width: 720px) {
      .grid { grid-template-columns: 1fr; }
      .sheet { padding: 24px 20px; }
      .contact-chip { text-align: left; }
    }
    .card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
    }
    h2 {
      margin: 0 0 10px;
      font-size: 15px;
      letter-spacing: -0.01em;
      border-bottom: 1px solid var(--border);
      padding-bottom: 6px;
    }
    p, li {
      font-size: 13px;
      color: #272725;
      margin: 0 0 8px;
    }
    ul {
      margin: 0;
      padding-left: 18px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 24px;
    }
    @media (max-width: 680px) {
      .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    .stat {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
      background: #FFFFFF;
    }
    .stat-num {
      font-size: 20px;
      font-weight: 700;
      display: block;
    }
    .stat-label {
      font-size: 11px;
      color: var(--muted);
    }
    .footer-bar {
      border-top: 1px solid var(--border);
      padding-top: 16px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 12px;
      color: var(--muted);
    }
    .footer-bar a {
      color: var(--ink);
      font-weight: 600;
    }
    .print-note {
      margin-top: 14px;
      text-align: center;
      font-size: 11px;
      color: var(--muted);
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .sheet { border: none; padding: 0; }
      .print-note { display: none; }
    }
  </style>
</head>
<body>
  <main class="sheet">
    <header class="header">
      <div>
        <div class="mono">2026 Speaker Media Kit &amp; Engagement Guide</div>
        <h1>Stephanie Osasumwen Egharevba</h1>
        <p class="subtitle">Digital Accessibility Consultant · WCAG 2.2 AA Auditor · Disability Inclusion Keynote Speaker</p>
      </div>
      <div class="contact-chip">
        <div>Lagos, Nigeria &amp; Global Remote</div>
        <div><a href="mailto:stephanieegharevba83@gmail.com">stephanieegharevba83@gmail.com</a></div>
        <div>+234 816 244 7467</div>
      </div>
    </header>

    <section class="stats" aria-label="Highlights">
      <div class="stat">
        <span class="stat-num">Top 3%</span>
        <span class="stat-label">Global Speakers on Sessionize</span>
      </div>
      <div class="stat">
        <span class="stat-num">Top 100</span>
        <span class="stat-label">ALX Nigeria Women in Tech (2025)</span>
      </div>
      <div class="stat">
        <span class="stat-num">200+</span>
        <span class="stat-label">Alumni Disability Community Founder</span>
      </div>
      <div class="stat">
        <span class="stat-num">WCAG 2.2</span>
        <span class="stat-label">AA Web &amp; Mobile Auditing</span>
      </div>
    </section>

    <section class="card" style="margin-bottom: 20px;">
      <h2>Approved 100-Word Speaker Bio</h2>
      <p>
        Stephanie Osasumwen Egharevba is a Nigerian Diversity &amp; Inclusion Leader, Disability Inclusion Specialist, and Public Speaker based in Lagos. Ranked in the Top 3% of Global Speakers on Sessionize and named among ALX Nigeria&rsquo;s Top 100 Women in Tech (2025), she serves as Associate Engagement Officer at Jobberman Nigeria and Talent Corp Ambassador for the Mastercard Foundation Associate Program. Previously Diversity &amp; Inclusion Lead for the Mastercard Foundation Youth Advisory Council Nigeria, where she founded the 200+ member Alumni Disability Community, she audits digital platforms against WCAG usability standards for Rushbox and enterprise clients, and is the author of <em>Code for Every Body</em>.
      </p>
    </section>

    <div class="grid">
      <section class="card">
        <h2>Core Keynote &amp; Workshop Topics</h2>
        <ul>
          <li><strong>AI &amp; The Right to Be Left Behind:</strong> Ensuring disability equity as artificial intelligence reshapes African labor and education.</li>
          <li><strong>Disability Is Not the Problem, Design Is:</strong> Practical WCAG 2.2 AA product leadership for engineering and UX teams.</li>
          <li><strong>Scaling Inclusive Talent Pipelines:</strong> Lessons from building the 200+ member Mastercard Foundation Alumni Disability Community.</li>
          <li><strong>Code for Every Body:</strong> Accessible digital ecosystems across low-bandwidth and mobile-first environments.</li>
        </ul>
      </section>

      <section class="card">
        <h2>Speaking &amp; Consulting Engagement Tiers</h2>
        <ul>
          <li><strong>Corporate &amp; International Keynotes:</strong> 30&ndash;60 min stage or virtual keynote + organizer prep briefing and Q&amp;A.</li>
          <li><strong>Full-Platform WCAG 2.2 AA Audit:</strong> Screen-reader, keyboard, color-contrast &amp; mobile usability audit with prioritized engineering remediation plan.</li>
          <li><strong>D&amp;I Strategy &amp; ERG Advisory:</strong> Multi-week inclusive hiring, workplace accommodations &amp; leadership workshops.</li>
          <li><strong>NGO / Academic / Ecosystem Rates:</strong> Subsidized honorarium and community tiers available upon request.</li>
        </ul>
        <p style="margin-top: 8px; font-size: 12px; color: #575652;">
          Tailored fee proposals are issued within 24&ndash;48 business hours based on format, audience size, and deliverables.
        </p>
      </section>
    </div>

    <footer class="footer-bar">
      <div>
        Book or request fee card: <a href="https://www.stephanieegharevba.com/enquiries">stephanieegharevba.com/enquiries</a>
      </div>
      <div>
        <a href="${calendarUrl}">1-on-1 Calendar</a> &middot;
        <a href="${linkedinUrl}">LinkedIn</a> &middot;
        <a href="${substackUrl}">The Unbias Project (Substack)</a>
      </div>
    </footer>
  </main>
  <p class="print-note">Tip: Press Ctrl+P (or Cmd+P) in your browser and select &ldquo;Save as PDF&rdquo; to share this one-pager with your event committee.</p>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Stephanie-Egharevba-Speaker-Media-Kit-2026.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
