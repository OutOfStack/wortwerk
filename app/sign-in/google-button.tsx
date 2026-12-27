import { useEffect, useEffectEvent, useRef, useState } from 'react';

type GoogleId = {
  initialize(options: {
    client_id: string; nonce: string; auto_select: false;
    callback: (response: { credential?: string }) => void;
  }): void;
  renderButton(element: HTMLElement, options: {
    type: 'standard'; text: 'continue_with'; size: 'large'; width: number;
  }): void;
};

declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

export function GoogleButton({ clientId, nonce, onCredential }: {
  clientId: string; nonce: string; onCredential: (credential: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const receive = useEffectEvent(onCredential);

  useEffect(() => {
    const target = container.current!;
    const script = document.createElement('script');
    let active = true;
    function render() {
      if (!active) return;
      const id = window.google?.accounts.id;
      if (!id) { setUnavailable(true); return; }
      // Only show the explicit account chooser. No One Tap or automatic sign-in after logout.
      id.initialize({
        client_id: clientId, nonce, auto_select: false,
        callback: ({ credential }) => { if (active && credential) receive(credential); },
      });
      id.renderButton(target, {
        type: 'standard', text: 'continue_with', size: 'large', width: Math.min(400, target.clientWidth),
      });
    }
    if (window.google?.accounts.id) render();
    else {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = render;
      script.onerror = () => { if (active) setUnavailable(true); };
      document.head.appendChild(script);
    }
    return () => { active = false; script.remove(); target.replaceChildren(); };
  }, [clientId, nonce]);

  return <>
    <div className="google-button" ref={container} hidden={unavailable} />
    {unavailable && <p role="status">Google sign-in couldn’t load. Check your connection and reload to try again.</p>}
  </>;
}
