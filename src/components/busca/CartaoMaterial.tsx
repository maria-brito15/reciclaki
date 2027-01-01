import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { formatarPontos } from '@/lib/formatadores';
import type { MaterialComPontos } from '@/types/api';
import { ItemPonto } from './ItemPonto';

export const SEM_LOCAL_ATIVO = 'Não encontramos local ativo para este material';

const NOMES_DA_COR: Record<string, string> = {
  AZUL: 'azul',
  VERMELHO: 'vermelha',
  VERMELHA: 'vermelha',
  VERDE: 'verde',
  AMARELO: 'amarela',
  AMARELA: 'amarela',
  MARROM: 'marrom',
  LARANJA: 'laranja',
  PRETO: 'preta',
  PRETA: 'preta',
  BRANCO: 'branca',
  BRANCA: 'branca',
  ROXO: 'roxa',
  ROXA: 'roxa',
  CINZA: 'cinza',
};

function nomeDaCor(corLixeira: string): string {
  return NOMES_DA_COR[corLixeira] ?? corLixeira.toLowerCase();
}

export function CartaoMaterial({ material }: { material: MaterialComPontos }) {
  const { pontos } = material;

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="rk-card-title">{material.nome}</h2>
          <div className="rk-acoes">
            <Badge variante="info">Lixeira {nomeDaCor(material.corLixeira)}</Badge>
            <Badge variante="neutro">
              {formatarPontos(material.pontosPorQuilo)}{' '}
              {material.pontosPorQuilo === 1 ? 'ponto' : 'pontos'} por kg
            </Badge>
            {material.perigoso ? <Badge variante="alerta">Perigoso</Badge> : null}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div>
          <h3 className="rk-card-subtitulo">Como separar</h3>
          <p>{material.instrucoesSeparacao}</p>
          {material.perigoso ? (
            <p className="rk-aviso rk-aviso--alerta" role="note">
              <strong>Material perigoso:</strong> não jogue no lixo comum. Leve só a um dos pontos
              abaixo, que aceitam perigosos.
            </p>
          ) : null}
        </div>

        <div>
          <h3 className="rk-card-subtitulo">Onde levar</h3>
          {pontos.length === 0 ? (
            <p>{SEM_LOCAL_ATIVO}.</p>
          ) : (
            <ul className="rk-lista" aria-label={`Pontos que aceitam ${material.nome}`}>
              {pontos.map((ponto) => (
                <li key={ponto.id}>
                  <ItemPonto ponto={ponto} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
