import { database } from "../../../../lib/database";
import { openSession } from "../../../../lib/garden-session";
import { hash } from "../../../../lib/security";

function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 11) digits = "55" + digits;
  if (digits.length < 12 || digits.length > 13 || !digits.startsWith("55"))
    return null;
  return digits;
}

export async function POST(request: Request) {
  try {
    const { phone } = await request.json();
    if (typeof phone !== "string")
      return Response.json(
        { error: "Informe um WhatsApp válido." },
        { status: 400 },
      );
    const normalized = normalizePhone(phone);
    if (!normalized)
      return Response.json(
        { error: "Use um número brasileiro com DDD." },
        { status: 400 },
      );
    const [person] =
      await database()`SELECT id, name, diaper IS NULL AS family, token_hash, avatar, seat FROM participations WHERE right(regexp_replace(contact, '\\D', '', 'g'), 10) = ${normalized.slice(-10)} ORDER BY created_at LIMIT 1`;
    if (!person) return Response.json({ mode: "new", phone: normalized });
    await openSession(person.id, person.name);
    return Response.json(
      {
        receipt: {
          id: person.id,
          name: person.name,
          family: person.family,
          inviteProof: person.family
            ? undefined
            : hash("family:" + person.token_hash),
        },
        registered: true,
        avatar: person.avatar,
        seat: person.seat,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível acessar este perfil agora." },
      { status: 503 },
    );
  }
}
