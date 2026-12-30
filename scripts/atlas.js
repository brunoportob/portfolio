// Os caracteres usados pela página e pelo disco do buraco negro, desenhados numa imagem só.

const ASCII = Array.from({ length: 94 }, (_, indice) => String.fromCharCode(33 + indice)); // 0 a 93: código
const COM_ACENTO = [..."ÀÁÂÃÇÉÊÍÓÔÕÚàáâãçéêíóôõú·©→←…"];

export const CARACTERES = [...ASCII, ...COM_ACENTO];
export const CARACTERES_DE_CODIGO = ASCII.length;
export const COLUNAS_DO_ATLAS = 16;

export function desenharAtlas(celula) {
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = COLUNAS_DO_ATLAS * celula;
  const pincel = atlas.getContext("2d");
  pincel.font = `600 ${celula * 0.8}px "JetBrains Mono", Consolas, monospace`;
  pincel.textAlign = "center";
  pincel.textBaseline = "middle";
  pincel.fillStyle = "#fff";
  CARACTERES.forEach((caractere, indice) => {
    const coluna = indice % COLUNAS_DO_ATLAS;
    const linha = Math.floor(indice / COLUNAS_DO_ATLAS);
    pincel.fillText(caractere, (coluna + 0.5) * celula, (linha + 0.52) * celula);
  });
  return atlas;
}
