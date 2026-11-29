import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function Credits() {
  const credits = await Promise.all(
    ["trees", "plants", "furniture", "terrain"].map(async (name) => ({
      name,
      text: await readFile(
        path.join(
          process.cwd(),
          `public/assets/garden/source/CREDITS-${name}.txt`,
        ),
        "utf8",
      ),
    })),
  );
  return (
    <main className="shell credits">
      <a href="/">Voltar ao convite</a>
      <h1>Arte feita por muita gente.</h1>
      <p>
        Nosso jardim utiliza arte livre do Liberated Pixel Cup. Obrigado aos
        artistas que tornaram esse pequeno mundo possível.
      </p>
      <h2>Personagens</h2>
      <p>
        Camadas do{" "}
        <a href="https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/tree/b029f677ca4007830a7ec8e4bdbd717b0d0eb361">
          Universal LPC Spritesheet Generator
        </a>
        , revisão b029f677. Recorte em quatro direções, recoloração, composição
        em camadas e adaptação visual das proporções para os assentos. Autoria,
        licença e fontes de cada uma das camadas no{" "}
        <a href="/assets/lpc/CREDITS-catalog.csv">
          créditos completos do catálogo
        </a>{" "}
        e nos{" "}
        <a href="/assets/lpc/CREDITS-selected.csv">
          créditos das bases e peças legadas
        </a>
        . Os sprites originais e o manifesto de caminhos estão em{" "}
        <a href="/assets/lpc/catalog-source/manifest.json">
          fontes dos personagens
        </a>
        .
      </p>
      <h2>Cenário</h2>
      <ul>
        <li>
          <a href="https://opengameart.org/content/lpc-trees">LPC Trees</a>
        </li>
        <li>
          <a href="https://opengameart.org/content/lpc-flowers-plants-fungi-wood">
            LPC Flowers / Plants / Fungi / Wood
          </a>
        </li>
        <li>
          <a href="https://opengameart.org/content/lpc-wooden-furniture">
            LPC Wooden Furniture
          </a>
        </li>
        <li>
          <a href="https://opengameart.org/content/lpc-terrains">
            LPC Terrains
          </a>
        </li>
      </ul>
      <p>
        Recortes e composição do jardim realizados para este projeto. O cenário
        adaptado é disponibilizado sob{" "}
        <a href="https://creativecommons.org/licenses/by-sa/3.0/">
          CC BY-SA 3.0
        </a>
        , com os créditos originais abaixo. Personagens mantêm a licença
        individual indicada nos CSVs. Os elementos próprios do cenário estão nos{" "}
        <a href="/assets/garden/sprites/woodland/CREDITS.md">
          créditos adicionais
        </a>
        . As licenças referem-se à arte, não aos dados dos convidados. Os
        arquivos-fonte e os scripts de composição acompanham o projeto.
      </p>
      {credits.map(({ name, text }) => (
        <details key={name}>
          <summary>Créditos completos: {name}</summary>
          <pre>{text}</pre>
        </details>
      ))}
    </main>
  );
}
