"use client";
import { InvitationSheet } from "./InvitationSheet";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { api, jsonRequest } from "../lib/client";
import { DEMO_MODE } from "../lib/demo";
import type { Avatar } from "../lib/types";

export type Identity = {
  id: string;
  token?: string;
  inviteProof?: string;
  name: string;
  family?: boolean;
  whatsapp?: boolean;
  contact?: string;
};
export type GoogleEntry = {
  receipt: Identity;
  registered: boolean;
  avatar: Avatar | null;
  seat: number | null;
};

type GoogleButton = {
  initialize: (settings: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (
    element: HTMLElement,
    settings: Record<string, string>,
  ) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleButton } };
  }
}

export function GoogleButtonControl({
  onGoogle,
  claim,
}: {
  onGoogle: (entry: GoogleEntry) => void;
  claim?: Identity;
}) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const button = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const sdk = window.google?.accounts.id;
    if (!ready || !sdk || !button.current || !clientId) return;
    let active = true;
    sdk.initialize({
      client_id: clientId,
      callback: async ({ credential }) => {
        if (!active) return;
        setBusy(true);
        setError("");
        try {
          const entry = await api<GoogleEntry>(
            "/api/auth/google",
            jsonRequest({
              credential,
              claim: claim && { id: claim.id, token: claim.token },
            }),
          );
          if (active) onGoogle(entry);
        } catch (e) {
          if (active) setError((e as Error).message);
        } finally {
          if (active) setBusy(false);
        }
      },
    });
    const host = button.current;
    let lastWidth = 0;
    const render = () => {
      const width = Math.floor(host.clientWidth);
      if (!width || width === lastWidth) return;
      lastWidth = width;
      host.replaceChildren();
      sdk.renderButton(host, {
        theme: "outline",
        size: "large",
        text: "signin_with",
        locale: "pt_BR",
        width: String(width),
      });
    };
    render();
    const observer = new ResizeObserver(render);
    observer.observe(host);
    return () => {
      observer.disconnect();
      active = false;
    };
  }, [clientId, ready, onGoogle, claim]);
  return (
    <>
      {clientId && !DEMO_MODE ? (
        <>
          <Script
            src="https://accounts.google.com/gsi/client"
            onReady={() => setReady(true)}
            onError={() =>
              setError(
                "O Google não carregou. Você pode recarregar a página ou continuar sem conta.",
              )
            }
          />
          <div className="google-action" ref={button} />
          {!ready && !error && (
            <small role="status">Carregando entrada com Google…</small>
          )}
        </>
      ) : (
        <p>
          Entrada com Google indisponível{" "}
          {DEMO_MODE ? "na demonstração" : "no momento"}.
        </p>
      )}
      {busy && <p role="status">Buscando sua participação…</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function EntryChoice({
  onGoogle,
  onWhatsAppNew,
  onBack,
}: {
  onGoogle: (entry: GoogleEntry) => void;
  onWhatsAppNew: (phone: string) => void;
  onBack: () => void;
}) {
  const [error, setError] = useState("");
  return (
    <InvitationSheet onBack={onBack}>
      <div className="sheet-entry">
        <h2>Entre ou participe</h2>
        <p>
          Com Google ou WhatsApp, você acessa seu perfil ou continua sua
          participação.
        </p>
        <div className="entry-primary">
          <GoogleButtonControl onGoogle={onGoogle} />
        </div>
        <div className="entry-divider">ou pelo WhatsApp</div>
        <div className="whatsapp-login-card">
          <h3>Acesse seu perfil</h3>
          <WhatsAppAccess
            onGoogle={onGoogle}
            onWhatsAppNew={onWhatsAppNew}
            onError={setError}
          />
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </InvitationSheet>
  );
}

function WhatsAppAccess({
  onGoogle,
  onWhatsAppNew,
  onError,
}: {
  onGoogle: (entry: GoogleEntry) => void;
  onWhatsAppNew: (phone: string) => void;
  onError: (message: string) => void;
}) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  async function access(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    onError("");
    try {
      const result = await api<GoogleEntry | { mode: "new"; phone: string }>(
        "/api/auth/whatsapp",
        jsonRequest({ phone }),
      );
      if ("mode" in result) onWhatsAppNew(result.phone);
      else onGoogle({ ...result, registered: true });
    } catch (error) {
      onError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={access}>
      <label>
        WhatsApp
        <input
          type="tel"
          autoComplete="tel"
          required
          minLength={10}
          maxLength={20}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="(00) 00000-0000"
        />
      </label>
      <button className="primary" disabled={busy}>
        {busy ? "Verificando…" : "Continuar"}
      </button>
      <small>Se já houver um perfil com esse número, vamos abri-lo.</small>
    </form>
  );
}
