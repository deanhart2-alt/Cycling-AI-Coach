import { Router, type IRouter } from "express";

const router: IRouter = Router();

// ── Privacy Policy ────────────────────────────────────────────────────────────

router.get("/legal/privacy", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy – DAG Coach</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;background:#050505;color:#e8e8e8;line-height:1.7;padding:0}
    .wrap{max-width:720px;margin:0 auto;padding:48px 24px 80px}
    header{margin-bottom:48px}
    .logo{font-size:22px;font-weight:800;color:#FF00A8;letter-spacing:-0.5px;margin-bottom:8px}
    h1{font-size:32px;font-weight:800;color:#fff;margin-bottom:8px}
    .updated{font-size:14px;color:#888;margin-bottom:0}
    h2{font-size:18px;font-weight:700;color:#fff;margin:36px 0 10px}
    p{margin-bottom:14px;color:#bbb}
    ul{padding-left:20px;margin-bottom:14px;color:#bbb}
    li{margin-bottom:6px}
    a{color:#FF00A8;text-decoration:none}
    a:hover{text-decoration:underline}
    footer{margin-top:60px;padding-top:24px;border-top:1px solid #1a1a1a;font-size:13px;color:#555}
  </style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="logo">DAG Coach</div>
    <h1>Privacy Policy</h1>
    <p class="updated">Last updated: 6 August 2026</p>
  </header>

  <p>DAG Coach ("we", "us", or "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and protect your information when you use the DAG Coach mobile application (the "App").</p>

  <h2>1. Information We Collect</h2>
  <p><strong>Account information.</strong> When you create an account, we collect your email address and a hashed password, which are stored securely via Supabase (our authentication provider).</p>
  <p><strong>Training profile.</strong> We collect information you voluntarily provide about your cycling training: name, age, sex, weight, FTP (functional threshold power), training goals, weekly availability, and preferences. This data is stored locally on your device using AsyncStorage and is never transmitted to our servers unless you explicitly sync it.</p>
  <p><strong>Training history.</strong> Workout logs, completed ride data, TSS scores, and coach chat conversations are stored locally on your device.</p>
  <p><strong>Purchase information.</strong> If you subscribe to DAG Coach Premium, your subscription status and purchase history are managed by RevenueCat, Inc. We do not process or store your payment card details.</p>

  <h2>2. How We Use Your Information</h2>
  <ul>
    <li>To authenticate you and maintain your session</li>
    <li>To generate personalised training plans based on your profile</li>
    <li>To deliver AI coaching responses tailored to your goals and current plan</li>
    <li>To manage your subscription and grant access to premium features</li>
    <li>To diagnose and fix crashes or technical issues in the App</li>
  </ul>

  <h2>3. Data Storage and Security</h2>
  <p>Your training data (profile, workouts, completed rides, coach conversations) is stored exclusively on your device using AsyncStorage. It is not uploaded to our servers. Deleting the App permanently removes this data from your device.</p>
  <p>Account authentication is managed by Supabase, Inc., which uses industry-standard encryption for data in transit (TLS) and at rest. Supabase's privacy policy is available at <a href="https://supabase.com/privacy" target="_blank">supabase.com/privacy</a>.</p>
  <p>Subscription data is managed by RevenueCat, Inc. RevenueCat's privacy policy is available at <a href="https://www.revenuecat.com/privacy" target="_blank">revenuecat.com/privacy</a>.</p>

  <h2>4. Data Sharing</h2>
  <p>We do not sell, trade, or rent your personal information to third parties. We share limited data only with the service providers listed above (Supabase for authentication, RevenueCat for subscriptions) as necessary to operate the App.</p>

  <h2>5. Account Deletion</h2>
  <p>You can delete your account at any time from <strong>Settings → Delete Account</strong> within the App. This action permanently removes all your training data from your device and revokes your authentication session. To request complete deletion of your authentication record from our systems, email us at <a href="mailto:privacy@dagcoach.app">privacy@dagcoach.app</a> and we will process your request within 30 days.</p>

  <h2>6. Children's Privacy</h2>
  <p>The App is not directed to individuals under the age of 13. We do not knowingly collect personal information from children under 13. If you believe we have inadvertently collected such information, please contact us immediately.</p>

  <h2>7. Your Rights (EEA / UK / California)</h2>
  <p>Depending on your jurisdiction, you may have the right to access, correct, or delete your personal data; to object to or restrict processing; and to data portability. To exercise these rights, contact us at <a href="mailto:privacy@dagcoach.app">privacy@dagcoach.app</a>.</p>
  <p>California residents: under the CCPA, you have the right to know what personal data we collect, the right to delete it, and the right to opt out of its sale (we do not sell data). To submit a CCPA request, email <a href="mailto:privacy@dagcoach.app">privacy@dagcoach.app</a>.</p>

  <h2>8. Changes to This Policy</h2>
  <p>We may update this Privacy Policy from time to time. We will notify you of significant changes by updating the "Last updated" date above. Continued use of the App after changes constitutes acceptance of the updated policy.</p>

  <h2>9. Contact Us</h2>
  <p>Questions about this Privacy Policy? Contact us at:<br />
  <a href="mailto:privacy@dagcoach.app">privacy@dagcoach.app</a></p>

  <footer>
    <p>© 2026 DAG Coach. All rights reserved. · <a href="/api/legal/terms">Terms of Use</a></p>
  </footer>
</div>
</body>
</html>`);
});

// ── Terms of Use ──────────────────────────────────────────────────────────────

router.get("/legal/terms", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Terms of Use – DAG Coach</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;background:#050505;color:#e8e8e8;line-height:1.7;padding:0}
    .wrap{max-width:720px;margin:0 auto;padding:48px 24px 80px}
    header{margin-bottom:48px}
    .logo{font-size:22px;font-weight:800;color:#FF00A8;letter-spacing:-0.5px;margin-bottom:8px}
    h1{font-size:32px;font-weight:800;color:#fff;margin-bottom:8px}
    .updated{font-size:14px;color:#888;margin-bottom:0}
    h2{font-size:18px;font-weight:700;color:#fff;margin:36px 0 10px}
    p{margin-bottom:14px;color:#bbb}
    ul{padding-left:20px;margin-bottom:14px;color:#bbb}
    li{margin-bottom:6px}
    a{color:#FF00A8;text-decoration:none}
    a:hover{text-decoration:underline}
    footer{margin-top:60px;padding-top:24px;border-top:1px solid #1a1a1a;font-size:13px;color:#555}
  </style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="logo">DAG Coach</div>
    <h1>Terms of Use</h1>
    <p class="updated">Last updated: 6 August 2026</p>
  </header>

  <p>These Terms of Use ("Terms") govern your use of the DAG Coach mobile application (the "App") operated by DAG Coach ("we", "us", or "our"). By using the App, you agree to these Terms.</p>

  <h2>1. Acceptance of Terms</h2>
  <p>By creating an account or using the App, you confirm that you are at least 13 years of age and agree to be bound by these Terms. If you do not agree, do not use the App.</p>

  <h2>2. Description of Service</h2>
  <p>DAG Coach provides personalised cycling training plans, AI-powered coaching advice, and workout tracking tools. The App uses your self-reported profile data (FTP, goals, availability) to generate training recommendations.</p>
  <p><strong>DAG Coach is not a medical service.</strong> All training plans and coaching responses are for informational and fitness purposes only. They do not constitute medical advice. Consult a qualified healthcare professional before starting any new exercise programme, especially if you have a medical condition.</p>

  <h2>3. Subscriptions and Payments</h2>
  <p>Certain features of the App ("Premium") require a paid subscription. Subscriptions are billed through the Apple App Store or Google Play Store and are subject to their respective terms.</p>
  <ul>
    <li>Subscriptions automatically renew unless cancelled at least 24 hours before the end of the current period.</li>
    <li>You can manage and cancel subscriptions in your App Store / Google Play account settings.</li>
    <li>Refunds are subject to Apple's and Google's refund policies.</li>
    <li>Prices may change. We will provide reasonable advance notice of price changes.</li>
  </ul>

  <h2>4. User Accounts</h2>
  <p>You are responsible for maintaining the security of your account credentials and for all activity that occurs under your account. Notify us immediately at <a href="mailto:support@dagcoach.app">support@dagcoach.app</a> if you suspect unauthorised access.</p>
  <p>You may delete your account at any time via <strong>Settings → Delete Account</strong>. Deleted accounts cannot be recovered.</p>

  <h2>5. Acceptable Use</h2>
  <p>You agree not to:</p>
  <ul>
    <li>Attempt to reverse-engineer, decompile, or extract source code from the App</li>
    <li>Use the App for any unlawful purpose or in violation of these Terms</li>
    <li>Attempt to circumvent any payment or subscription mechanism</li>
    <li>Interfere with the App's servers or infrastructure</li>
  </ul>

  <h2>6. Disclaimer of Warranties</h2>
  <p>The App is provided "as is" and "as available" without warranties of any kind, express or implied. We do not warrant that the App will be error-free, uninterrupted, or meet your specific requirements. Training plans are algorithmically generated and may not be suitable for all individuals.</p>

  <h2>7. Limitation of Liability</h2>
  <p>To the maximum extent permitted by law, DAG Coach shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the App, including injury sustained during any workout generated by the App.</p>

  <h2>8. Intellectual Property</h2>
  <p>All content, branding, algorithms, and software in the App are the property of DAG Coach and are protected by intellectual property laws. You may not copy, reproduce, or distribute any part of the App without our express written permission.</p>

  <h2>9. Governing Law</h2>
  <p>These Terms are governed by the laws of England and Wales. Any disputes shall be subject to the exclusive jurisdiction of the courts of England and Wales.</p>

  <h2>10. Changes to These Terms</h2>
  <p>We may update these Terms from time to time. Continued use of the App after changes constitutes acceptance of the updated Terms. We will provide notice of material changes via the App or email.</p>

  <h2>11. Contact</h2>
  <p>Questions about these Terms? Contact us at:<br />
  <a href="mailto:support@dagcoach.app">support@dagcoach.app</a></p>

  <footer>
    <p>© 2026 DAG Coach. All rights reserved. · <a href="/api/legal/privacy">Privacy Policy</a></p>
  </footer>
</div>
</body>
</html>`);
});

export default router;
