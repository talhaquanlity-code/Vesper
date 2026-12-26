import { ArrowLeft, Radar } from 'lucide-react';

function TermsContent() {
  return (
    <>
      <h1 style={H1}>Terms of Service</h1>
      <p style={META}>Last updated: 27 December 2026</p>
      <p style={P}>
        These terms are an agreement between you and [LEGAL NAME], based in [COUNTRY] (&ldquo;Vesper&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By creating an account or using Vesper, you agree to them. If you use Vesper for a company, you confirm you may accept these terms on its behalf.
      </p>

      <h2 style={H2}>1. What Vesper does</h2>
      <p style={P}>Vesper is a web app for tracking contract renewals. You enter your contract details, and Vesper calculates notice deadlines, shows upcoming renewals and emails reminders.</p>
      <p style={P}>Vesper does not cancel, renew or negotiate contracts for you, and it does not give legal or financial advice.</p>

      <h2 style={H2}>2. Reminders are an aid, not a guarantee</h2>
      <p style={P}>Reminders depend on the dates you enter and on email systems we do not control. An email can be delayed, filtered as spam or not delivered.</p>
      <p style={{ ...P, fontWeight: 700, color: '#111111' }}>
        You are responsible for checking your contract dates and for sending any cancellation or notice on time. Check important deadlines against the original contract and keep your own record of them.
      </p>

      <h2 style={H2}>3. Your account</h2>
      <ul style={UL}>
        <li>You must be at least 18 and give accurate information.</li>
        <li>Keep your login details secure. You are responsible for activity in your account.</li>
        <li>Tell us at abdulwahabchughtaipk@gmail.com if you think someone else has used your account.</li>
      </ul>

      <h2 style={H2}>4. Plans and pricing</h2>
      <p style={P}>
        <strong>Solo</strong> is free for a limited time and includes 1 user, 1 workspace and up to 50 contracts that are not cancelled. We may end the free period or introduce a price. We will email you at least 30 days before we do, and we will not charge you unless you choose a paid plan.
      </p>
      <p style={P}>
        <strong>Team</strong> is arranged directly with us. The price, billing period, payment method, cancellation and refund terms are agreed in writing before you pay.
      </p>

      <h2 style={H2}>5. Workspaces and members</h2>
      <p style={P}>Workspace admins can invite and remove members and manage workspace data. Members of a workspace can see its contracts and decision history. Only invite people who should have that access.</p>

      <h2 style={H2}>6. Your content</h2>
      <p style={P}>You own the information you put into Vesper. You allow us to store, process and display it only as needed to run, secure and support the service. You confirm that you have the right to add it, including other people&apos;s names and email addresses.</p>
      <p style={P}>You can export your contracts as a CSV file.</p>

      <h2 style={H2}>7. Acceptable use</h2>
      <p style={P}>You may not:</p>
      <ul style={UL}>
        <li>break the law or infringe someone else&apos;s rights</li>
        <li>try to access accounts or data that are not yours</li>
        <li>interfere with the service, get around plan limits or send unwanted email through it</li>
        <li>resell or copy the service without our written permission</li>
      </ul>

      <h2 style={H2}>8. Availability and changes</h2>
      <p style={P}>We aim to keep Vesper available but do not promise uninterrupted service. We may change or remove features. If we plan to shut Vesper down, we will give you reasonable notice so you can export your data.</p>

      <h2 style={H2}>9. Ending your account</h2>
      <p style={P}>You can stop using Vesper at any time and ask us to delete your account at abdulwahabchughtaipk@gmail.com. We may suspend or close an account that breaks these terms or puts the service or other users at risk. Where reasonable, we will tell you first.</p>

      <h2 style={H2}>10. Disclaimer</h2>
      <p style={P}>Vesper is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we give no warranties, including that the service will be error-free or that every reminder will arrive.</p>

      <h2 style={H2}>11. Limit of liability</h2>
      <p style={P}>To the extent the law allows, we are not liable for indirect losses or for lost profits, revenue or data. This includes costs from a contract that renewed, or a deadline that was missed. Our total liability for all claims is limited to the greater of the amount you paid us in the 12 months before the claim or US$50.</p>
      <p style={P}>Nothing in these terms limits liability that cannot be limited by law, or removes rights you have as a consumer.</p>

      <h2 style={H2}>12. Changes to these terms</h2>
      <p style={P}>We may update these terms. We will email you about important changes at least 14 days before they take effect. If you do not agree, you can stop using Vesper before then.</p>

      <h2 style={H2}>13. Governing law</h2>
      <p style={P}>These terms are governed by the laws of [COUNTRY], and its courts will handle disputes. If you are a consumer, you may also have rights under the laws of the place where you live.</p>

      <h2 style={H2}>14. Contact</h2>
      <p style={{ ...P, whiteSpace: 'pre-line' }}>
        {'[LEGAL NAME]\n[BUSINESS ADDRESS]\nabdulwahabchughtaipk@gmail.com'}
      </p>
    </>
  );
}

function PrivacyContent() {
  return (
    <>
      <h1 style={H1}>Privacy Policy</h1>
      <p style={META}>Last updated: 27 December 2026</p>
      <p style={P}>
        This policy explains what information Vesper collects, why, and the choices you have. Vesper is run by [LEGAL NAME], based in [COUNTRY] (&ldquo;we&rdquo;, &ldquo;us&rdquo;).
      </p>

      <h2 style={H2}>Information we collect</h2>
      <p style={P}><strong>Account details.</strong> Your name, email address and, if you provide one, profile picture. If you use a password, it is stored only as a one-way hash that we cannot read. If you sign in with Google, we receive your name, email address and profile picture. We do not receive your Google password.</p>
      <p style={P}><strong>Information you add.</strong> Contract details such as vendor names, costs, dates, notes, cancellation instructions, and owner names and email addresses. We also store workspace details, invites, reminder status and your decision and savings history.</p>
      <p style={P}><strong>Technical information.</strong> Our hosting providers record standard log data, such as IP address, browser type and time of request.</p>
      <p style={P}>Vesper does not need sensitive information such as passwords, bank details or government ID numbers. Please do not put these in contract notes.</p>

      <h2 style={H2}>How we use it</h2>
      <ul style={UL}>
        <li>to provide your account, workspaces and dashboard</li>
        <li>to send renewal reminders, invites and account emails</li>
        <li>to secure the service, fix problems and answer support requests</li>
        <li>to meet legal obligations</li>
      </ul>
      <p style={P}>If the law where you live requires a legal basis, we rely on our contract with you to provide the service, our legitimate interest in keeping it secure and working, and legal obligations.</p>
      <p style={P}>We do not sell your information, show ads or use your contract data to train AI models.</p>

      <h2 style={H2}>Information from Google</h2>
      <p style={P}>We use the information Google gives us only to create your account and sign you in. We do not sell it or use it for advertising.</p>

      <h2 style={H2}>Who can see it</h2>
      <p style={P}><strong>Your workspace.</strong> Other members can see the contracts and history in that workspace, along with your name and email address.</p>
      <p style={P}><strong>Our service providers</strong>, which process information for us:</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', margin: '10px 0 18px 0', fontSize: 13.5 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #E5E7EB', textAlign: 'left' }}>
            <th style={{ padding: '8px 10px', color: '#111111', fontWeight: 700 }}>Provider</th>
            <th style={{ padding: '8px 10px', color: '#111111', fontWeight: 700 }}>Purpose</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Supabase', 'Database, sign-in and server functions'],
            ['Vercel', 'Website hosting'],
            ['Resend', 'Sending email'],
            ['Google', 'Google sign-in, if you choose it'],
          ].map(([prov, purpose]) => (
            <tr key={prov} style={{ borderBottom: '1px solid #F3F4F6' }}>
              <td style={{ padding: '8px 10px', fontWeight: 600, color: '#111111' }}>{prov}</td>
              <td style={{ padding: '8px 10px', color: '#4B5563' }}>{purpose}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={P}>We may also share information if the law requires it, to protect people or the service, or as part of a sale or transfer of the business. If that happens, we will tell you.</p>

      <h2 style={H2}>Where it is stored</h2>
      <p style={P}>Our providers may process information outside your country. Where the law requires it, we use appropriate safeguards for those transfers.</p>

      <h2 style={H2}>How long we keep it</h2>
      <p style={P}>We keep your information while your account is open. When you ask us to delete your account, we delete or anonymise your personal information within 30 days, unless the law requires us to keep it. Copies in backups are removed as those backups expire. Information in a workspace shared with other people may remain available to them.</p>

      <h2 style={H2}>Cookies and browser storage</h2>
      <p style={P}>Vesper uses browser storage that is needed to keep you signed in. We do not use advertising cookies.</p>

      <h2 style={H2}>If someone else added your details</h2>
      <p style={P}>A Vesper user may add your name and email address as a contract owner or invite you to a workspace. We use those details only to show who is responsible and to send the related emails. To have them removed, contact us.</p>

      <h2 style={H2}>Your choices</h2>
      <p style={P}>You can ask us to:</p>
      <ul style={UL}>
        <li>give you a copy of your information</li>
        <li>correct or delete it</li>
        <li>limit or stop certain uses</li>
      </ul>
      <p style={P}>Email abdulwahabchughtaipk@gmail.com. We will reply within 30 days. You may also have the right to complain to your local data protection authority.</p>

      <h2 style={H2}>Security</h2>
      <p style={P}>We use encrypted connections, hashed passwords and database rules that keep each workspace separate. No online service can be completely secure. If a breach affects your information, we will tell you as the law requires.</p>

      <h2 style={H2}>Children</h2>
      <p style={P}>Vesper is for business use and is not intended for anyone under 18.</p>

      <h2 style={H2}>Changes</h2>
      <p style={P}>We will update this page if our practices change and email you about important changes.</p>

      <h2 style={H2}>Contact</h2>
      <p style={{ ...P, whiteSpace: 'pre-line' }}>
        {'[LEGAL NAME]\n[BUSINESS ADDRESS]\nabdulwahabchughtaipk@gmail.com'}
      </p>
    </>
  );
}

const H1 = { fontSize: 28, fontWeight: 800, letterSpacing: '-0.025em', color: '#111111', margin: '0 0 6px 0' };
const H2 = { fontSize: 16, fontWeight: 800, color: '#111111', margin: '26px 0 8px 0' };
const META = { fontSize: 12.5, color: '#6B7280', margin: '0 0 18px 0' };
const P = { fontSize: 14, lineHeight: 1.65, color: '#374151', margin: '0 0 12px 0' };
const UL = { fontSize: 14, lineHeight: 1.65, color: '#374151', margin: '0 0 14px 0', paddingLeft: 20 };

export function LegalPage({ type }) {
  const isTerms = type === 'terms';
  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#EEF1F5', padding: '32px 16px 64px 16px' }}>
      <div style={{ maxWidth: 740, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <a
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: '#111111',
              textDecoration: 'none',
              fontSize: 13.5,
              fontWeight: 700,
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Vesper</span>
          </a>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 800, color: '#111111' }}>
            <span
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                backgroundColor: '#111111',
                color: '#D4F83C',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Radar size={14} strokeWidth={2.4} />
            </span>
            <span>Vesper</span>
          </div>
        </div>

        <article
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: 24,
            padding: '32px 36px',
            boxShadow: '0 12px 34px -10px rgba(17,17,17,0.06)',
          }}
        >
          {isTerms ? <TermsContent /> : <PrivacyContent />}
        </article>

        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            fontSize: 12,
            color: '#6B7280',
            paddingTop: 6,
          }}
        >
          <a href="/terms" style={{ color: isTerms ? '#111111' : '#6B7280', fontWeight: isTerms ? 700 : 500, textDecoration: 'none' }}>
            Terms of Service
          </a>
          <a href="/privacy" style={{ color: !isTerms ? '#111111' : '#6B7280', fontWeight: !isTerms ? 700 : 500, textDecoration: 'none' }}>
            Privacy Policy
          </a>
        </footer>
      </div>
    </div>
  );
}
