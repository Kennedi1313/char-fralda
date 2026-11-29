"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Flower2, UserRound } from "lucide-react";
import { Avatar } from "./Avatar";
import { Garden } from "./Garden";
import { GuestDialog } from "./GuestDialog";
import {
  GoogleButtonControl,
  type GoogleEntry,
  type Identity as Receipt,
} from "./EntryChoice";
import { DEMO_MODE } from "../lib/demo";
import type { Avatar as AvatarType, Participation } from "../lib/types";

type Props = {
  signedIn: boolean;
  receipt: Receipt | null;
  googleEntry: GoogleEntry | null;
  guests: Participation[];
  avatar: AvatarType;
  seat?: number;
  seated: boolean;
  canChooseSeat: boolean;
  gardenReady: boolean;
  error: string;
  busy: boolean;
  detail: Participation | null;
  showSeatSuccess: boolean;
  inviteLink: string;
  copyStatus: string;
  onShareInvite: () => void;
  onCopyInvite: () => void;
  onInviteDialogChange: (open: boolean) => void;
  onSeatClick: (seat: number, guest?: Participation) => void;
  onSeatConfirm: () => void;
  onChangeSeat: () => void;
  onGuestDialogClose: () => void;
  onSeatSuccessDialogChange: (open: boolean) => void;
  onGoogleLinked: (entry: GoogleEntry) => void;
};

export function GardenStage({
  signedIn,
  receipt,
  googleEntry,
  guests,
  avatar,
  seat,
  seated,
  canChooseSeat,
  gardenReady,
  error,
  busy,
  detail,
  showSeatSuccess,
  inviteLink,
  copyStatus,
  onShareInvite,
  onCopyInvite,
  onInviteDialogChange,
  onSeatClick,
  onSeatConfirm,
  onChangeSeat,
  onGuestDialogClose,
  onSeatSuccessDialogChange,
  onGoogleLinked,
}: Props) {
  return (
    <section
      className="garden-screen immersive-screen"
      aria-label="Escolha seu lugar no jardim"
    >
      <header className="experience-header">
        {!signedIn && (
          <div>
            <span className="eyebrow">SEU CANTINHO NESSA HISTÓRIA</span>
          </div>
        )}
        {signedIn && (
          <a className="secondary profile-nav-button" href="/perfil">
            <UserRound size={17} aria-hidden="true" /> Perfil
          </a>
        )}
        {canChooseSeat && !receipt?.family && (
          <button
            id="invite-family-button"
            className="secondary"
            onClick={onShareInvite}
          >
            Trazer minha família
          </button>
        )}
      </header>

      <Dialog.Root open={!!inviteLink} onOpenChange={onInviteDialogChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className="dialog family-invite-dialog"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              document.getElementById("invite-family-button")?.focus();
            }}
          >
            <Dialog.Close className="close" aria-label="Fechar">
              ×
            </Dialog.Close>
            <Dialog.Title>Trazer minha família</Dialog.Title>
            <Dialog.Description>
              Quem receber este convite pode criar um personagem e escolher uma
              cadeira sem reservar outro presente.
            </Dialog.Description>
            <label>
              Envie este link para sua família
              <input
                readOnly
                value={inviteLink}
                onFocus={(event) => event.target.select()}
              />
            </label>
            <button className="primary" onClick={onCopyInvite}>
              Copiar link
            </button>
            <p role="status">{copyStatus}</p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {gardenReady && !canChooseSeat && error && <p role="alert">{error}</p>}
      <div className="garden-map-region">
        <Garden
          pending={!gardenReady}
          guests={guests}
          selected={seat}
          previewAvatar={avatar}
          canSelect={canChooseSeat && !seated}
          ownId={receipt?.id}
          immersive
          onSeat={onSeatClick}
        />
        {!gardenReady && (
          <div className="garden-loading">
            {error ? (
              <div className="garden-loading-card">
                <p role="alert">{error}</p>
                <button className="secondary" onClick={() => location.reload()}>
                  Tentar novamente
                </button>
              </div>
            ) : (
              <div className="garden-loading-pill" role="status">
                <Flower2 size={22} aria-hidden="true" />
                Carregando os convidados…
              </div>
            )}
          </div>
        )}
      </div>

      {canChooseSeat && (
        <footer className="experience-footer">
          <div className="seat-confirmation">
            <Avatar value={avatar} />
            <div>
              <strong>{receipt?.name}</strong>
            </div>
          </div>
          {seated && !signedIn ? null : seated ? (
            <button className="primary" disabled={busy} onClick={onChangeSeat}>
              Mudar de cadeira
            </button>
          ) : (
            <button
              className="primary"
              disabled={!seat || busy}
              onClick={onSeatConfirm}
            >
              {busy
                ? "Guardando…"
                : seat
                  ? `Confirmar cadeira ${seat}`
                  : "Escolha uma cadeira"}
            </button>
          )}
        </footer>
      )}

      <GuestDialog guest={detail} close={onGuestDialogClose} />
      <SeatSuccessDialog
        open={showSeatSuccess}
        signedIn={signedIn}
        receipt={receipt}
        googleEntry={googleEntry}
        onOpenChange={onSeatSuccessDialogChange}
        onGoogleLinked={onGoogleLinked}
      />
    </section>
  );
}

function SeatSuccessDialog({
  open,
  signedIn,
  receipt,
  googleEntry,
  onOpenChange,
  onGoogleLinked,
}: {
  open: boolean;
  signedIn: boolean;
  receipt: Receipt | null;
  googleEntry: GoogleEntry | null;
  onOpenChange: (open: boolean) => void;
  onGoogleLinked: (entry: GoogleEntry) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog">
          <Dialog.Close className="close" aria-label="Fechar">
            ×
          </Dialog.Close>
          <Dialog.Title>Você já está sentado no jardim!</Dialog.Title>
          <Dialog.Description>
            {DEMO_MODE
              ? "Sua presença está confirmada nesta demonstração. No site publicado, todos poderão ver você no jardim."
              : "Sua presença está confirmada e agora todos podem ver você no jardim."}
          </Dialog.Description>
          {!signedIn && !DEMO_MODE && receipt && (
            <p>
              Quer poder voltar e mudar seu visual ou sua cadeira? Vincule o
              Google para guardar este mesmo personagem e presente na sua conta.
            </p>
          )}
          {signedIn && !googleEntry?.receipt.whatsapp && (
            <p>Seu lugar está vinculado à sua conta Google.</p>
          )}
          <div className="seat-dialog-actions">
            {!signedIn && !DEMO_MODE && receipt && (
              <GoogleButtonControl claim={receipt} onGoogle={onGoogleLinked} />
            )}
            <Dialog.Close className="primary">Continuar no jardim</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
