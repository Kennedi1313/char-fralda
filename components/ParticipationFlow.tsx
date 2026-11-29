"use client";
import type { CatalogItem } from "../lib/catalog";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  jsonRequest,
  passGuestToGarden,
  takeGuestForGarden,
} from "../lib/client";
import { DEMO_MODE } from "../lib/demo";
import {
  Avatar as AvatarType,
  defaultAvatar,
  Participation,
} from "../lib/types";
import { InvitationSheet } from "./InvitationSheet";
import { CharacterCreator } from "./CharacterCreator";
import { ParticipationForm, Registration } from "./ParticipationForm";
import { GardenStage } from "./GardenStage";

import { type GoogleEntry, type Identity as Receipt } from "./EntryChoice";
type Stage = "form" | "invitation" | "character" | "garden";
export function ParticipationFlow({
  onClose,
  startInGarden = false,
  sponsor = null,

  googleEntry = null,
}: {
  onClose: () => void;
  startInGarden?: boolean;
  sponsor?: string | null;

  googleEntry?: GoogleEntry | null;
}) {
  const [stage, setStage] = useState<Stage>(startInGarden ? "garden" : "form");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const counts = Object.fromEntries(catalog.map((i) => [i.id, i.reserved]));
  const [guests, setGuests] = useState<Participation[]>([]);
  const [avatar, setAvatar] = useState<AvatarType>(defaultAvatar);
  const [seat, setSeat] = useState<number>();
  const [gardenReady, setGardenReady] = useState(false);
  const [detail, setDetail] = useState<Participation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seated, setSeated] = useState(false);
  const [showSeatSuccess, setShowSeatSuccess] = useState(false);
  const [characterSaved, setCharacterSaved] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [chosenGifts, setChosenGifts] = useState<{
    diaper: string;
    gift: string;
  } | null>(null);
  const router = useRouter();
  const initialGuest = useRef<Receipt | null>(null);
  const [signedIn, setSignedIn] = useState(
    !!googleEntry && !googleEntry.receipt.whatsapp,
  );
  const linked = useCallback((entry: GoogleEntry) => {
    setReceipt(entry.receipt);
    setSignedIn(true);
  }, []);
  useEffect(() => {
    // A page restored from the browser's back/forward cache is a new visit.
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  useEffect(() => {
    let active = true;
    if (startInGarden) {
      initialGuest.current ??= takeGuestForGarden();
      Promise.all([
        api<Participation[]>("/api/participations"),
        initialGuest.current || DEMO_MODE
          ? null
          : api<GoogleEntry | null>("/api/auth/session"),
      ])
        .then(([rows, account]) => {
          if (!active) return;
          setGuests(rows);
          const identity = account?.receipt ?? initialGuest.current;
          const own = rows.find((person) => person.id === identity?.id);
          if (identity && own) {
            setReceipt(identity);
            setSignedIn(!!account);
            setSeat(own.seat ?? undefined);
            setSeated(own.seat !== null);
            if (own.avatar) {
              setAvatar(own.avatar);
              setCharacterSaved(true);
            }
          }
          if (account && own) {
            const action = new URLSearchParams(location.search).get("acao");
            if (action === "personagem") setStage("character");
            if (action === "cadeira" && own.avatar) {
              setSeated(false);
              setSeat(undefined);
            }
            if (action) history.replaceState(history.state, "", "/jardim");
          }
          setGardenReady(true);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    } else {
      if (googleEntry) {
        setReceipt(googleEntry.receipt);
        if (googleEntry.registered) {
          location.assign("/perfil");
          return;
        }
      }
      api<CatalogItem[]>("/api/catalog")
        .then(setCatalog)
        .catch((e) => setError(e.message));
    }
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [stage]);
  const refreshGarden = async () => {
    const rows = await api<Participation[]>("/api/participations");
    setGuests(rows);
    return rows;
  };
  async function submit(form: Registration) {
    setError("");
    setBusy(true);
    setChosenGifts({ diaper: form.diaper, gift: form.gift });
    const identity = receipt
      ? { ...receipt, name: form.name, family: sponsor !== null }
      : {
          id: crypto.randomUUID(),
          token: Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
            n.toString(16).padStart(2, "0"),
          ).join(""),
          name: form.name,
          family: sponsor !== null,
        };
    setReceipt(identity);
    try {
      await api(
        "/api/participations",
        jsonRequest({
          ...identity,
          ...form,
          sponsor,
          account: signedIn,
          whatsappAccount: !!googleEntry?.receipt.whatsapp,
        }),
      );
      if (googleEntry?.receipt.whatsapp) setSignedIn(true);
      setStage(sponsor !== null ? "character" : "invitation");
    } catch (e) {
      setError((e as Error).message);
      api<CatalogItem[]>("/api/catalog")
        .then(setCatalog)
        .catch(() => {});
    } finally {
      setBusy(false);
    }
  }
  async function enterGarden() {
    setBusy(true);
    try {
      if (stage === "character")
        await api(
          "/api/seats",
          jsonRequest({ ...receipt, avatar, avatarOnly: true }),
        );
      if (startInGarden) {
        await refreshGarden();
        setCharacterSaved(true);
        setStage("garden");
      } else {
        if (!signedIn && receipt) passGuestToGarden(receipt);
        router.push("/jardim");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function shareInvite() {
    if (!receipt) return;
    const digest = async (value: string) =>
      Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(value),
          ),
        ),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
    const proof =
      receipt.inviteProof ??
      (receipt.token
        ? await digest("family:" + (await digest(receipt.token)))
        : null);
    if (!proof) return;
    const link = new URL("/", location.origin);
    link.searchParams.set("familia", receipt.id + "." + proof);
    setCopyStatus("");
    setInviteLink(link.href);
  }
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopyStatus("Link copiado!");
    } catch {
      setCopyStatus("Selecione o link acima e copie manualmente.");
    }
  }
  async function saveSeat() {
    setBusy(true);
    setError("");
    try {
      await api("/api/seats", jsonRequest({ ...receipt, seat, avatar }));
      setGuests((current) =>
        current.map((person) =>
          person.id === receipt?.id
            ? { ...person, seat: seat ?? null, avatar }
            : person,
        ),
      );
      setSeated(true);
      setShowSeatSuccess(true);
      await refreshGarden();
    } catch (e) {
      setError((e as Error).message);
      await refreshGarden().catch(() => {});
    } finally {
      setBusy(false);
    }
  }
  if (stage === "character")
    return (
      <CharacterCreator
        value={avatar}
        onChange={(value) => {
          setAvatar(value);
        }}
        onBack={() => {
          setError("");
          if (startInGarden) {
            const saved = guests.find(
              (person) => person.id === receipt?.id,
            )?.avatar;
            if (saved) setAvatar(saved);
            setStage("garden");
          } else setStage("invitation");
        }}
        onContinue={enterGarden}
        busy={busy}
        error={error}
      />
    );
  const canChooseSeat = !!receipt && characterSaved;
  if (stage === "garden")
    return (
      <GardenStage
        signedIn={signedIn}
        receipt={receipt}
        googleEntry={googleEntry}
        guests={guests}
        avatar={avatar}
        seat={seat}
        seated={seated}
        canChooseSeat={canChooseSeat}
        gardenReady={gardenReady}
        error={error}
        busy={busy}
        detail={detail}
        showSeatSuccess={showSeatSuccess}
        inviteLink={inviteLink}
        copyStatus={copyStatus}
        onShareInvite={shareInvite}
        onCopyInvite={copyInvite}
        onInviteDialogChange={(open) => {
          if (!open) setInviteLink("");
        }}
        onSeatClick={(number, person) => {
          if (!canChooseSeat) {
            if (person) setDetail(person);
            return;
          }
          if (seated && !person) return;
          if (person && (person.id !== receipt?.id || seated))
            setDetail(person);
          else {
            setSeat(number);
            setSeated(false);
          }
        }}
        onSeatConfirm={saveSeat}
        onChangeSeat={() => {
          setSeat(undefined);
          setSeated(false);
        }}
        onGuestDialogClose={() => setDetail(null)}
        onSeatSuccessDialogChange={setShowSeatSuccess}
        onGoogleLinked={linked}
      />
    );
  return (
    <InvitationSheet onBack={onClose}>
      {stage === "form" ? (
        <ParticipationForm
          initialName={googleEntry?.receipt.name ?? ""}
          initialContact={googleEntry?.receipt.contact ?? ""}
          whatsappEntry={!!googleEntry?.receipt.whatsapp}
          onSubmit={submit}
          busy={busy}
          error={error}
          family={sponsor !== null}
          sponsor={sponsor !== null}
          catalog={catalog}
          counts={counts}
        />
      ) : (
        <div className="confirmation">
          <span className="letter-flower">✿</span>
          <p className="eyebrow">SEU CARINHO JÁ CHEGOU</p>
          <h2>
            Obrigada,
            <br />
            {receipt?.name}!
          </h2>
          <section className="gift-receipt">
            <h3>Seu carinho para o Estêvão</h3>
            {chosenGifts?.diaper && (
              <p>
                <strong>Fralda</strong>
                <span>
                  {catalog.find((item) => item.id === chosenGifts.diaper)
                    ?.name ?? chosenGifts.diaper}
                </span>
              </p>
            )}
            {chosenGifts?.gift && (
              <p>
                <strong>Mimo</strong>
                <span>
                  {catalog.find((item) => item.id === chosenGifts.gift)?.name ??
                    chosenGifts.gift.replace(/^custom:/, "")}
                </span>
              </p>
            )}
            <a
              className="primary"
              href="/perfil"
              style={{
                marginTop: 20,
                textDecoration: "none",
                display: "block",
                width: "100%",
                textAlign: "center",
              }}
            >
              Meu perfil
            </a>
          </section>
          <div className="garden-invite">
            <h3>Quer deixar um pedacinho de você no jardim?</h3>
            <p>
              Primeiro, crie seu personagem do seu jeitinho. Depois, escolha uma
              cadeira no nosso jardim encantado.
            </p>
            <button
              className="primary"
              style={{
                marginTop: 20,
                display: "block",
                width: "100%",
                textAlign: "center",
              }}
              onClick={() => {
                setError("");
                if (characterSaved || seated) enterGarden();
                else setStage("character");
              }}
            >
              {characterSaved || seated
                ? "Ir até o jardim"
                : "Sim, quero criar meu personagem"}
            </button>
          </div>
        </div>
      )}
    </InvitationSheet>
  );
}
