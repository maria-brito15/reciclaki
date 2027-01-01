// A demonstração não tem token do Vercel Blob, então o app usa o caminho de desenvolvimento.
const indisponivel = async (..._args: unknown[]): Promise<never> => {
  throw new Error('Sem Vercel Blob na demonstração');
};

export const put = indisponivel;
export const get = indisponivel as unknown as (
  ...args: unknown[]
) => Promise<{ statusCode: number; stream: ReadableStream } | null>;
