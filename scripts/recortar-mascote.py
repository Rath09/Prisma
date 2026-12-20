"""Recorta as poses do esquilo (D21) e gera as imagens de public/marca/.

Uso (a partir da raiz do projeto):  python scripts/recortar-mascote.py

Entrada (em Documentos/):
  - Squirrel Developer Emote Sticker Set.png: 1536x1024, grade 3x2, fundo marrom escuro.
  - Mascote-soft_skillo.png: logo Soft Skillo com fundo transparente.
Saída (em public/marca/): mascote-<pose>.webp (320 px, círculo) e soft-skillo.png (480 px de largura).
O fundo escuro das poses fica dentro do círculo: combina com o laranja e o preto da marca.
Roda uma vez; as imagens geradas são versionadas.
"""

from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
FOLHA = RAIZ / "Documentos" / "Squirrel Developer Emote Sticker Set.png"
LOGO = RAIZ / "Documentos" / "Mascote-soft_skillo.png"
SAIDA = RAIZ / "public" / "marca"

# Linha de cima, da esquerda para a direita; depois a linha de baixo.
POSES = [
    "bracos-cruzados",
    "notebook",
    "joinha",
    "pensativo",
    "comemorando",
    "relaxando",
]
COLUNAS = 3
TAMANHO = 320
SUPER = 4  # máscara desenhada em tamanho maior e reduzida: borda do círculo sem serrilhado


def recortar_pose(folha: Image.Image, indice: int) -> Image.Image:
    celula_l = folha.width // COLUNAS
    celula_a = folha.height // 2
    col, lin = indice % COLUNAS, indice // COLUNAS
    caixa = (col * celula_l, lin * celula_a, (col + 1) * celula_l, (lin + 1) * celula_a)
    celula = folha.crop(caixa).convert("RGB")
    lado = min(celula.size)
    esq = (celula.width - lado) // 2
    topo = (celula.height - lado) // 2
    quadrado = celula.crop((esq, topo, esq + lado, topo + lado)).resize(
        (TAMANHO, TAMANHO), Image.LANCZOS
    )
    mascara = Image.new("L", (TAMANHO * SUPER, TAMANHO * SUPER), 0)
    ImageDraw.Draw(mascara).ellipse((0, 0, TAMANHO * SUPER - 1, TAMANHO * SUPER - 1), fill=255)
    mascara = mascara.resize((TAMANHO, TAMANHO), Image.LANCZOS)
    saida = quadrado.convert("RGBA")
    saida.putalpha(mascara)
    return saida


def main() -> None:
    SAIDA.mkdir(parents=True, exist_ok=True)
    folha = Image.open(FOLHA)
    for i, nome in enumerate(POSES):
        destino = SAIDA / f"mascote-{nome}.webp"
        recortar_pose(folha, i).save(destino, "WEBP", quality=82, method=6)
        print(f"{destino.name}: {destino.stat().st_size / 1024:.1f} KB")

    logo = Image.open(LOGO).convert("RGBA")
    caixa = logo.getbbox()  # tira a margem transparente em volta
    if caixa:
        logo = logo.crop(caixa)
    altura = round(logo.height * 480 / logo.width)
    logo = logo.resize((480, altura), Image.LANCZOS)
    destino = SAIDA / "soft-skillo.png"
    # Paleta de 128 cores (com transparência): o logo cai de ~300 KB para menos de 60 KB.
    logo = logo.quantize(colors=128, method=Image.Quantize.FASTOCTREE)
    logo.save(destino, "PNG", optimize=True)
    print(f"{destino.name}: {logo.width}x{logo.height}, {destino.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
