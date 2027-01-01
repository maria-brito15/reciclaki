// src/components/denuncias/situacoes.test.ts
import { describe, expect, it } from 'vitest';
import { PROXIMA_SITUACAO_DENUNCIA } from './situacoes';

describe('PROXIMA_SITUACAO_DENUNCIA', () => {
  it('segue a sequência completa até RESOLVIDA', () => {
    expect(PROXIMA_SITUACAO_DENUNCIA.RECEBIDA).toBe('ENCAMINHADA_REGIONAL');
    expect(PROXIMA_SITUACAO_DENUNCIA.ENCAMINHADA_REGIONAL).toBe('EQUIPE_DESIGNADA');
    expect(PROXIMA_SITUACAO_DENUNCIA.EQUIPE_DESIGNADA).toBe('RESOLVIDA');
  });

  it('RESOLVIDA é terminal', () => {
    expect(PROXIMA_SITUACAO_DENUNCIA.RESOLVIDA).toBeNull();
  });
});
