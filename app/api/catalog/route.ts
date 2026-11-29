import { randomUUID } from "node:crypto";
import { database } from "../../../lib/database";
import { isFamily } from "../../../lib/security";
import type { CatalogItem } from "../../../lib/catalog";
export async function GET() {
  try {
    return Response.json(
      await database()`SELECT id,kind,name,brands,suggestion_url AS "suggestionUrl",quantity,active,reserved FROM gift_stock ORDER BY position`,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível carregar a lista." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  if (!isFamily(request))
    return Response.json({ error: "Senha inválida." }, { status: 401 });
  try {
    const {
      id,
      createKey,
      kind,
      name,
      brands,
      suggestionUrl,
      quantity,
      active,
    } = await request.json();
    const giftSuggestion =
      typeof suggestionUrl === "string" ? suggestionUrl.trim() : "";
    if (
      (createKey !== undefined &&
        (typeof createKey !== "string" ||
          !/^[a-f0-9-]{36}$/.test(createKey))) ||
      (id !== undefined && typeof id !== "string") ||
      !["diaper", "gift"].includes(kind) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 80 ||
      !Array.isArray(brands) ||
      brands.length > 12 ||
      brands.some((b) => typeof b !== "string" || b.length > 80) ||
      (suggestionUrl !== undefined && typeof suggestionUrl !== "string") ||
      giftSuggestion.length > 500 ||
      (!!giftSuggestion && !/^https:\/\//i.test(giftSuggestion)) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      quantity > 100000 ||
      typeof active !== "boolean"
    )
      return Response.json(
        { error: "Confira o nome, as marcas e a quantidade." },
        { status: 400 },
      );
    const sql = database();
    const saved = await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(513280)`;
      if (id !== undefined) {
        const [row] = await tx<
          CatalogItem[]
        >`SELECT kind,reserved FROM gift_stock WHERE id=${id}`;
        if (row && row.kind !== kind && row.reserved > 0)
          return "Alguém já escolheu este item. Arquive-o e cadastre outro com o tipo correto.";
        if (!row || row.reserved > quantity) return false;
        await tx`UPDATE gift_catalog SET kind=${kind}, name=${name.trim()}, brands=${brands}, suggestion_url=${kind === "gift" ? giftSuggestion || null : null}, quantity=${quantity}, active=${active} WHERE id=${id}`;
      } else {
        await tx`INSERT INTO gift_catalog(id,kind,name,brands,suggestion_url,quantity,active) VALUES(${createKey ?? randomUUID()},${kind},${name.trim()},${brands},${kind === "gift" ? giftSuggestion || null : null},${quantity},${active}) ON CONFLICT(id) DO NOTHING`;
      }
      return true;
    });
    return saved === true
      ? Response.json({ ok: true })
      : Response.json(
          {
            error:
              saved ||
              "Confira o item e mantenha uma quantidade igual ou maior que as reservas.",
          },
          { status: 409 },
        );
  } catch {
    return Response.json(
      { error: "Não foi possível salvar o item." },
      { status: 503 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isFamily(request))
    return Response.json({ error: "Senha inválida." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Informe o item." }, { status: 400 });
  try {
    const deleted = await database().begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(513280)`;
      const [row] = await tx`SELECT reserved FROM gift_stock WHERE id=${id}`;
      if (row?.reserved > 0) return false;
      await tx`DELETE FROM gift_catalog WHERE id=${id}`;
      return true;
    });
    return deleted
      ? Response.json({ ok: true })
      : Response.json(
          {
            error:
              "Alguém já escolheu este item. Você pode arquivá-lo em Editar.",
          },
          { status: 409 },
        );
  } catch {
    return Response.json(
      { error: "Não foi possível excluir o item." },
      { status: 503 },
    );
  }
}
