import { useEffect, useEffectEvent, useRef, useState } from 'react';

type GoogleId = {
  initialize(options: {
    client_id: string; nonce?: string; auto_select: false;
    callback: (response: { credential?: string }) => void;
  }): void;
  revoke(subject: string, callback: (result: { successful: boolean }) => void): void;
  renderButton(element: HTMLElement, options: {
    type: 'standard'; text: 'continue_with'; size: 'large'; width: number;
  }): void;
};

declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

function loadGoogle(): Promise<GoogleId> {
  if (window.google?.accounts.id) return Promise.resolve(window.google.accounts.id);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => window.google?.accounts.id ? resolve(window.google.accounts.id) : reject();
    script.onerror = () => reject();
    document.head.appendChild(script);
  });
}

// The local change has already succeeded even if Google is blocked or never responds.
export async function revokeGoogle(clientId: string | undefined, subject: string) {
  if (!clientId) return false;
  const initialized = !!window.google?.accounts.id;
  const revoke = loadGoogle().then(id => {
    if (!initialized) id.initialize({ client_id: clientId, auto_select: false, callback: () => {} });
    return new Promise<boolean>(resolve => id.revoke(subject, result => resolve(result.successful)));
  });
  return Promise.race([revoke, new Promise<boolean>(resolve => setTimeout(() => resolve(false), 5000))])
    .catch(() => false);
}

export function GoogleButton({ clientId, nonce, onCredential }: {
  clientId: string; nonce: string; onCredential: (credential: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const receive = useEffectEvent(onCredential);

  useEffect(() => {
    const target = container.current!;
    let active = true;
    loadGoogle().then(id => {
      if (!active) return;
      // Only show the explicit account chooser. No One Tap or automatic sign-in after logout.
      id.initialize({
        client_id: clientId, nonce, auto_select: false,
        callback: ({ credential }) => { if (active && credential) receive(credential); },
      });
      id.renderButton(target, {
        type: 'standard', text: 'continue_with', size: 'large', width: Math.min(400, target.clientWidth),
      });
    }).catch(() => { if (active) setUnavailable(true); });
    return () => { active = false; target.replaceChildren(); };
  }, [clientId, nonce]);

  return <>
    <div className="google-button" ref={container} hidden={unavailable} />
    {unavailable && <p role="status">Google sign-in couldn’t load. Check your connection and reload to try again.</p>}
  </>;
}
