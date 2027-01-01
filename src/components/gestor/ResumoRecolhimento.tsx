import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LinkBotao } from '@/components/ui/link-botao';
import { formatarKg } from '@/lib/formatadores';
import type { OpcoesRecolhimento } from '@/types/api';
import { BarraOcupacao } from './BarraOcupacao';

interface ResumoRecolhimentoProps {
  ponto?: OpcoesRecolhimento['pontos'][number];
  pesoTotalKg: number;
  enviando: boolean;
}

/** Coluna lateral: peso total, ocupação atual do ponto (antes do envio) e ações. */
export function ResumoRecolhimento({ ponto, pesoTotalKg, enviando }: ResumoRecolhimentoProps) {
  return (
    <aside>
      <Card>
        <CardHeader>
          <CardTitle>Resumo</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <label className="rk-label" htmlFor="peso-total">
              Peso total calculado
            </label>
            <output className="rk-resumo__valor" id="peso-total" aria-live="polite">
              {formatarKg(pesoTotalKg)}
            </output>
            <p className="rk-dica">O servidor confere a soma dos itens antes de gravar.</p>
          </div>

          {ponto ? (
            <div>
              <p className="rk-barra__titulo">
                Ocupação atual do ponto{' '}
                {ponto.situacao === 'INATIVO' ? <Badge variante="neutro">Inativo</Badge> : null}
              </p>
              {ponto.materiais.map((m) => (
                <BarraOcupacao
                  key={m.tipoMaterialId}
                  rotulo={m.nome}
                  contexto={ponto.nome}
                  acumuladoKg={m.acumuladoKg}
                  capacidadeMaximaKg={m.capacidadeMaximaKg}
                />
              ))}
            </div>
          ) : null}

          <div className="rk-acoes">
            <Button type="submit" carregando={enviando}>
              {enviando ? 'Registrando...' : 'Registrar recolhimento'}
            </Button>
            <LinkBotao variante="contorno" href="/gestor/recolhimentos">
              Cancelar
            </LinkBotao>
          </div>
        </CardContent>
      </Card>
    </aside>
  );
}
