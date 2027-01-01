// src/components/mapa/CardPonto.tsx
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Lixeira } from '@/components/comum/Lixeira';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { formatarDistancia, formatarKg } from '@/lib/formatadores';
import { linkDeRota, type Coordenadas } from '@/lib/geo';
import type { DiaSemana, Endereco, Ponto } from '@/types/api';
import { LinkBotao } from '@/components/ui/link-botao';

const NOME_DO_DIA: Record<DiaSemana, string> = {
  SEG: 'Seg',
  TER: 'Ter',
  QUA: 'Qua',
  QUI: 'Qui',
  SEX: 'Sex',
  SAB: 'Sáb',
  DOM: 'Dom',
};

export function formatarEndereco(endereco: Endereco): string {
  const rua = [endereco.logradouro, endereco.numero].filter(Boolean).join(', ');
  const complemento = endereco.complemento ? ` (${endereco.complemento})` : '';

  return `${rua}${complemento} - ${endereco.bairro}, ${endereco.cidade}/${endereco.estado}`;
}

interface CardPontoProps {
  ponto: Ponto;

  linkDetalhe?: boolean;

  acoes?: ReactNode;

  /** Nível do título do card, ou `oculto` quando a página já mostra o nome em um `h1`. */
  titulo?: 'h2' | 'h3' | 'oculto';
}

export function CardPonto({ ponto, linkDetalhe = false, acoes, titulo = 'h3' }: CardPontoProps) {
  const Titulo = titulo === 'oculto' ? null : titulo;
  const inativo = ponto.situacao === 'INATIVO';

  const visaoDoGestor = ponto.capacidadeMaximaKg !== undefined;

  return (
    <Card data-testid="card-ponto">
      <CardHeader>
        <div className="rk-ponto__topo">
          {Titulo ? (
            <Titulo className="rk-card-title">
              {linkDetalhe ? <Link href={`/pontos/${ponto.id}`}>{ponto.nome}</Link> : ponto.nome}
            </Titulo>
          ) : null}
          <div className="rk-acoes">
            {inativo ? <Badge variante="neutro">Inativo</Badge> : null}
            {ponto.distanciaMetros !== undefined ? (
              <Badge variante="info">a {formatarDistancia(ponto.distanciaMetros)}</Badge>
            ) : null}
          </div>
        </div>
        <p>
          <span>{formatarEndereco(ponto.endereco)}</span>
        </p>
        {ponto.telefone ? (
          <p>
            <a href={`tel:${ponto.telefone.replace(/[^\d+]/g, '')}`}>{ponto.telefone}</a>
          </p>
        ) : null}
      </CardHeader>

      <CardContent>
        {inativo ? <p>Este ponto está inativo e não recebe descartes.</p> : null}

        <section aria-label={`Horário de funcionamento: ${ponto.nome}`}>
          <h4 className="rk-card-subtitulo">Horário de funcionamento</h4>
          {ponto.horarioFuncionamento.length > 0 ? (
            <ul className="rk-lista-texto">
              {ponto.horarioFuncionamento.map((horario, indice) => (
                <li key={indice}>
                  {horario.diasSemana.map((dia) => NOME_DO_DIA[dia]).join(', ')}:{' '}
                  {horario.horaInicio} às {horario.horaFim}
                </li>
              ))}
            </ul>
          ) : (
            <p>Horário não informado.</p>
          )}
          {linkDetalhe ? null : <p>Horário informativo: confirme com o ponto antes de ir.</p>}
        </section>

        <section aria-label={`Materiais aceitos: ${ponto.nome}`}>
          <h4 className="rk-card-subtitulo">Materiais aceitos</h4>
          {ponto.materiaisAceitos.length > 0 ? (
            <ul className="rk-lista rk-lista--chips">
              {ponto.materiaisAceitos.map((material) => (
                <li key={material.tipoMaterialId}>
                  <Badge variante={material.perigoso ? 'alerta' : 'neutro'}>
                    <Lixeira cor={material.corLixeira} tamanho={14} />
                    {material.nome}
                    {material.perigoso ? ' (perigoso)' : ''}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhum material cadastrado.</p>
          )}
        </section>

        {visaoDoGestor ? (
          <section aria-label={`Capacidade e acumulado: ${ponto.nome}`} data-testid="capacidade-gestor">
            <h4 className="rk-card-subtitulo">Capacidade (visível só para o gestor)</h4>
            <p>Capacidade do ponto: {formatarKg(ponto.capacidadeMaximaKg!)}</p>
            <ul className="rk-lista-texto">
              {ponto.materiaisAceitos.map((material) => (
                <li key={material.tipoMaterialId}>
                  {material.nome}: {formatarKg(material.acumuladoKg ?? 0)} acumulados de{' '}
                  {formatarKg(material.capacidadeMaximaKg ?? 0)}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </CardContent>

      <CardFooter>
        <a
          className="rk-btn rk-btn--primario"
          href={linkDeRota(ponto.localizacao as Coordenadas)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Traçar rota
        </a>
        {linkDetalhe ? <LinkBotao variante="contorno" href={`/pontos/${ponto.id}`}>Ver detalhes</LinkBotao> : null}
        {acoes}
      </CardFooter>
    </Card>
  );
}
