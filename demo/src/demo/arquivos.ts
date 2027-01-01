// "node:fs/promises" e "node:path" para as fotos: elas ficam no IndexedDB do navegador.
import { gravar, ler } from './armazem';

export async function mkdir(_pasta: string, _opcoes?: unknown): Promise<void> {}

export async function writeFile(caminho: string, conteudo: Uint8Array): Promise<void> {
  await gravar('fotos', caminho, new Uint8Array(conteudo));
}

export async function readFile(caminho: string): Promise<Uint8Array<ArrayBuffer>> {
  const conteudo = await ler<Uint8Array<ArrayBuffer>>('fotos', caminho);

  if (!conteudo) throw new Error('Arquivo não encontrado');

  return conteudo;
}

const caminho = { join: (...partes: string[]) => partes.join('/') };

export default caminho;
