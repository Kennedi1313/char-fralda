"use client";
import { FormEvent, useState } from "react";
import { CUSTOM_GIFT_PREFIX, CUSTOM_GIFT_MAX_LENGTH } from "../data/items";
import type { CatalogItem } from "../lib/catalog";
import { relationships } from "../data/relationships";
import { GiftCard } from "./GiftCard";
export type Registration = {
  name: string;
  contact: string;
  relationship: string;
  diaper: string;
  gift: string;
  message: string;
};
export function ParticipationForm({
  initialName = "",
  initialContact = "",
  whatsappEntry = false,
  onSubmit,
  busy,
  error,
  counts,
  catalog,
  family = false,
  sponsor = false,
}: {
  initialName?: string;
  initialContact?: string;
  whatsappEntry?: boolean;
  onSubmit: (form: Registration) => void;
  busy: boolean;
  error: string;
  family?: boolean;
  sponsor?: boolean;
  catalog: CatalogItem[];
  counts: Record<string, number>;
}) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Registration>({
    name: initialName,
    contact: initialContact,
    relationship: "",
    diaper: "",
    gift: "",
    message: "",
  });
  const [other, setOther] = useState("");
  const [customGift, setCustomGift] = useState("");
  const [mimosOpen, setMimosOpen] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (family || step === 2) {
      const messageField = event.currentTarget.elements.namedItem("message");
      if (messageField instanceof HTMLTextAreaElement) {
        messageField.setCustomValidity(
          form.message.trim() ? "" : "Escreva seu depoimento.",
        );
        if (!form.message.trim()) {
          messageField.reportValidity();
          return;
        }
      }
    }
    if (!family && !sponsor && step < 2) {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    onSubmit({
      ...form,
      gift:
        form.gift === CUSTOM_GIFT_PREFIX
          ? CUSTOM_GIFT_PREFIX + customGift.trim()
          : form.gift,
      relationship:
        form.relationship === "Outro vínculo"
          ? other.trim()
          : form.relationship,
    });
  }
  return (
    <>
      <ol className="form-stepper">
        {(family
          ? ["Convite da família"]
          : sponsor
            ? ["Sobre você"]
            : ["Sobre você", "Presentes", "Seu recado"]
        ).map((label, i) => (
          <li key={label} aria-current={step === i ? "step" : undefined}>
            <span>{i < step ? "✓" : i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <form
        className={step === 1 ? "present-form" : undefined}
        key={step}
        onSubmit={submit}
      >
        {step === 0 && (
          <>
            <h2>Quem vem ao chá?</h2>
            <p>Conte seu nome e como você conhece a família.</p>
            <label>
              Seu nome
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Como podemos te chamar?"
              />
            </label>
            <label>
              Seu vínculo com o Estêvão
              <select
                required
                value={form.relationship}
                onChange={(e) =>
                  setForm({ ...form, relationship: e.target.value })
                }
              >
                <option value="" disabled>
                  Selecione seu parentesco ou vínculo
                </option>
                {relationships.map((label) => (
                  <option key={label}>{label}</option>
                ))}
              </select>
            </label>
            {form.relationship === "Outro vínculo" && (
              <label>
                Conte para a gente
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  placeholder="Ex.: tia de coração"
                />
              </label>
            )}
            <label>
              WhatsApp <small>obrigatório para acessar seu perfil</small>
              <input
                type="tel"
                autoComplete="tel"
                required
                minLength={10}
                maxLength={20}
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="(00) 00000-0000"
              />
            </label>
            {family && (
              <label>
                Seu depoimento para o Estêvão
                <textarea
                  name="message"
                  required
                  maxLength={1000}
                  rows={4}
                  value={form.message}
                  onChange={(event) => {
                    event.target.setCustomValidity("");
                    setForm({ ...form, message: event.target.value });
                  }}
                  placeholder="Escreva um desejo ou uma mensagem carinhosa…"
                />
              </label>
            )}
          </>
        )}
        {step === 1 && !sponsor && (
          <>
            <div className="present-options">
              <h2>O que você quer trazer?</h2>
              <fieldset>
                {!catalog.some(
                  (i) =>
                    i.active && i.kind === "diaper" && i.quantity > i.reserved,
                ) && <p>Nenhuma fralda disponível no momento.</p>}
                <div className="gift-grid">
                  {catalog
                    .filter((i) => i.active && i.kind === "diaper")
                    .map((item) => (
                      <GiftCard
                        key={item.id}
                        item={item}
                        counts={counts}
                        group="diaper"
                        checked={form.diaper === item.id}
                        onChange={() => setForm({ ...form, diaper: item.id })}
                      />
                    ))}
                </div>
              </fieldset>
              <details
                className="mimos-accordion"
                open={mimosOpen}
                onToggle={(event) => setMimosOpen(event.currentTarget.open)}
              >
                <summary style={{ cursor: "pointer", fontSize: "1.6em" }}>
                  {" "}
                  Quero dar um mimo também!
                </summary>
                <fieldset>
                  <div className="gift-grid">
                    {catalog
                      .filter((i) => i.active && i.kind === "gift")
                      .map((item) => (
                        <GiftCard
                          key={item.id}
                          item={item}
                          counts={counts}
                          checked={form.gift === item.id}
                          group="gift"
                          onChange={() => setForm({ ...form, gift: item.id })}
                        />
                      ))}
                  </div>
                  <label className="custom-gift-option">
                    <input
                      type="radio"
                      name="gift"
                      checked={form.gift === CUSTOM_GIFT_PREFIX}
                      onChange={() =>
                        setForm({ ...form, gift: CUSTOM_GIFT_PREFIX })
                      }
                    />
                    Outro mimo
                  </label>
                  {form.gift === CUSTOM_GIFT_PREFIX && (
                    <label>
                      Qual mimo você quer trazer?
                      <input
                        required
                        pattern=".*\S.*"
                        maxLength={CUSTOM_GIFT_MAX_LENGTH}
                        value={customGift}
                        onChange={(event) => setCustomGift(event.target.value)}
                        placeholder="Ex.: uma manta feita à mão"
                        onInvalid={() => setMimosOpen(true)}
                      />
                    </label>
                  )}
                </fieldset>
              </details>
            </div>
          </>
        )}
        {step === 2 && !sponsor && (
          <>
            <h2>Um recado para Estêvão</h2>
            <p>Um desejo, uma lembrança ou um simples “estamos aqui”.</p>
            <label>
              <textarea
                name="message"
                required
                maxLength={1000}
                rows={6}
                value={form.message}
                onChange={(event) => {
                  event.target.setCustomValidity("");
                  setForm({ ...form, message: event.target.value });
                }}
                placeholder="Querido Estêvão…"
              />
            </label>
            <p>
              Seu depoimento ficará visível para todos os visitantes do jardim.
            </p>
          </>
        )}
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <div className="form-actions">
          {step > 0 && (
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => setStep(step - 1)}
            >
              Voltar
            </button>
          )}
          <button
            className="primary"
            disabled={
              busy ||
              (step === 1 &&
                !catalog.some(
                  (i) =>
                    i.id === form.diaper && i.active && i.quantity > i.reserved,
                ))
            }
          >
            {busy
              ? "Salvando…"
              : family
                ? "Criar meu personagem"
                : sponsor
                  ? "Criar meu perfil"
                  : step === 2
                    ? "Confirmar meu carinho"
                    : "Continuar"}
          </button>
        </div>
      </form>
    </>
  );
}
