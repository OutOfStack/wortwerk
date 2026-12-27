import LegalPage from '../legal-page';

export const metadata = { title: 'Terms of service — Wortwerk' };

export default function Terms() {
  return <LegalPage title="Terms of service"
    summary="Wortwerk is a free German practice tool for beginners. These terms apply whether you practise as a guest or sign in.">
    <section>
      <h2>Using Wortwerk</h2>
      <p>By using Wortwerk, you agree to these terms. You can practise vocabulary, grammar, listening and reading at your own pace. The exercises cover part of A1 and A2. Scores, levels and streaks describe your practice here and do not certify language proficiency.</p>
      <p>Exercises and feedback can contain mistakes or miss valid answers. Some recordings use generated voices. If you spot a problem, please tell us which exercise you were doing.</p>
    </section>
    <section>
      <h2>Your account</h2>
      <p>Use an email address or Google account you control. Keep your password and sign-in codes private. Sign out on shared devices and contact us if you think someone else has accessed your account.</p>
      <p>You can link Google to a password account after confirming your password. Both methods open the same saved progress. If you started with Google, add a password before disconnecting it.</p>
      <p>To permanently delete your account and saved progress, choose <strong>Help and settings → Delete account</strong>. You can also request deletion by email using the contact below.</p>
    </section>
    <section>
      <h2>Saving your work</h2>
      <p>Guest progress stays in one browser. If you clear site data or change devices, you may lose it. Signing in starts or resumes separate account progress.</p>
      <p>When you practise offline, reconnect and let your answers sync before clearing browser data. If two devices have different saves, review the choices carefully. Replacing a saved copy can discard progress.</p>
    </section>
    <section>
      <h2>Fair use and learning materials</h2>
      <p>Use Wortwerk lawfully. Do not access another learner’s account, bypass access controls, interfere with the service or overload it with automated requests.</p>
      <p>You can use the exercises for personal practice and share the conversation prompts provided for that purpose. Respect the rights of authors, artists and other contributors. Separate licences may apply to individual materials.</p>
    </section>
    <section>
      <h2>Other services and availability</h2>
      <p>Google sign-in, external reading links and apps you choose for conversation practice have their own terms and privacy policies. You decide what to share with those services.</p>
      <p>Wortwerk may change or be unavailable during updates or outages. We cannot guarantee uninterrupted access or recovery of lost work. These terms do not limit any rights you have under applicable law.</p>
    </section>
  </LegalPage>;
}
