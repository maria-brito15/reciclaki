// src/lib/config.ts
function ler(nome: string): string {
  const valor = process.env[nome];

  if (!valor) throw new Error(`Variável de ambiente ausente: ${nome} (veja .env.example).`);

  return valor;
}

function lerNumero(nome: string, padrao: number): number {
  const bruto = process.env[nome];

  if (!bruto) return padrao;

  const numero = Number(bruto);

  if (!Number.isFinite(numero) || numero <= 0) {
    throw new Error(`Variável de ambiente inválida: ${nome} deve ser um número maior que 0.`);
  }

  return numero;
}

export const LIMITE_DEMANDA_POPULAR = 15;

export const config = {
  get restheartUrl(): string {
    return ler('RESTHEART_URL');
  },
  get restheartUsername(): string {
    return ler('RESTHEART_USERNAME');
  },
  get restheartPassword(): string {
    return ler('RESTHEART_PASSWORD');
  },
  get restheartDatabase(): string {
    return process.env.RESTHEART_DATABASE || 'reciclaki';
  },
  get restheartTimeoutMs(): number {
    return lerNumero('RESTHEART_TIMEOUT_MS', 10_000);
  },
  get jwtSecret(): string {
    const segredo = ler('JWT_SECRET');

    if (segredo.length < 32) throw new Error('JWT_SECRET deve ter 32 caracteres ou mais.');

    return segredo;
  },
  get blobToken(): string {
    return ler('BLOB_READ_WRITE_TOKEN');
  },
  get seedSenha(): string {
    return ler('SEED_SENHA');
  },

  get limiteDemandaPopular(): number {
    return lerNumero('LIMITE_DEMANDA_POPULAR', LIMITE_DEMANDA_POPULAR);
  },

  get pesoMaximoItemKg(): number {
    return lerNumero('PESO_MAXIMO_ITEM_KG', 200);
  },
  get producao(): boolean {
    return process.env.NODE_ENV === 'production';
  },
};

export const DURACAO_SESSAO_SEGUNDOS = 60 * 60 * 24 * 7;
