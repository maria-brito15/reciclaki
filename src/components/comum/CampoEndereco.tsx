// src/components/comum/CampoEndereco.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { mascararCep } from '@/lib/mascaras';
import type { Endereco } from '@/types/api';

interface CampoEnderecoProps {
  valor: Endereco;
  aoMudar: (endereco: Endereco) => void;
  erros?: Record<string, string>;
  prefixoErro?: string;
}

interface RespostaViaCep {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

const CAMPOS: {
  chave: keyof Endereco;
  rotulo: string;
  autoComplete: string;
  larguraCheia?: boolean;
  modo?: 'numeric';
}[] = [
  { chave: 'cep', rotulo: 'CEP', autoComplete: 'postal-code', larguraCheia: true, modo: 'numeric' },
  { chave: 'logradouro', rotulo: 'Rua', autoComplete: 'address-line1', larguraCheia: true },
  { chave: 'numero', rotulo: 'Número', autoComplete: 'off', modo: 'numeric' },
  { chave: 'complemento', rotulo: 'Complemento', autoComplete: 'address-line2' },
  { chave: 'bairro', rotulo: 'Bairro', autoComplete: 'off', larguraCheia: true },
  { chave: 'cidade', rotulo: 'Cidade', autoComplete: 'address-level2' },
  { chave: 'estado', rotulo: 'UF', autoComplete: 'address-level1' },
];

export function CampoEndereco({
  valor,
  aoMudar,
  erros = {},
  prefixoErro = 'endereco',
}: CampoEnderecoProps) {
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoCep, setAvisoCep] = useState<string | null>(null);
  const ultimoCepBuscado = useRef('');
  const valorAtual = useRef(valor);

  useEffect(() => {
    valorAtual.current = valor;
  }, [valor]);

  async function buscarCep(cepDigitado: string) {
    const cepLimpo = cepDigitado.replace(/\D/g, '');

    if (cepLimpo.length < 8) {
      ultimoCepBuscado.current = '';
      setAvisoCep(null);

      return;
    }

    if (cepLimpo.length !== 8 || cepLimpo === ultimoCepBuscado.current) return;

    ultimoCepBuscado.current = cepLimpo;
    setBuscandoCep(true);
    setAvisoCep(null);

    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);

      if (!resposta.ok) throw new Error('Falha ao consultar CEP');

      const dados = (await resposta.json()) as RespostaViaCep;

      if (dados.erro) {
        setAvisoCep('CEP não encontrado. Preencha o endereço manualmente.');

        return;
      }

      const atual = valorAtual.current;

      aoMudar({
        ...atual,
        logradouro: dados.logradouro || atual.logradouro,
        bairro: dados.bairro || atual.bairro,
        cidade: dados.localidade || atual.cidade,
        estado: (dados.uf || atual.estado).toUpperCase(),
      });
    } catch {
      // Permite tentar o mesmo CEP de novo (basta editar e digitar outra vez).
      ultimoCepBuscado.current = '';
      setAvisoCep('Não foi possível consultar o CEP agora. Preencha o endereço manualmente.');
    } finally {
      setBuscandoCep(false);
    }
  }

  return (
    <fieldset className="rk-fieldset">
      <legend className="rk-legend">Endereço</legend>
      <p className="rk-campo__dica">
        Ao digitar o CEP, consultamos o serviço público ViaCEP (de terceiros) para preencher o
        endereço. Você pode corrigir os campos.
      </p>
      <div className="rk-endereco-grid">
        {CAMPOS.map(({ chave, rotulo, autoComplete, larguraCheia, modo }) => {
          const erro = erros[`${prefixoErro}.${chave}`];
          const id = `${prefixoErro}-${chave}`;

          return (
            <div key={chave} className={larguraCheia ? 'rk-campo rk-col-full' : 'rk-campo'}>
              <Label htmlFor={id}>{rotulo}</Label>
              <Input
                id={id}
                name={id}
                value={valor[chave] ?? ''}
                autoComplete={autoComplete}
                inputMode={modo}
                aria-describedby={
                  [erro ? `${id}-erro` : null, chave === 'cep' && avisoCep ? `${id}-aviso` : null]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                placeholder={chave === 'cep' ? 'Digite os 8 números do CEP' : undefined}
                maxLength={chave === 'estado' ? 2 : chave === 'cep' ? 9 : undefined}
                aria-invalid={Boolean(erro)}
                onChange={(e) => {
                  const novoTexto =
                    chave === 'estado'
                      ? e.target.value.toUpperCase()
                      : chave === 'cep'
                        ? mascararCep(e.target.value)
                        : e.target.value;
                  const proximo = { ...valor, [chave]: novoTexto };

                  valorAtual.current = proximo;
                  aoMudar(proximo);

                  if (chave === 'cep') void buscarCep(novoTexto);
                }}
              />
              {chave === 'cep' && buscandoCep ? (
                <span className="rk-cep-status">Buscando endereço...</span>
              ) : null}
              {chave === 'cep' && avisoCep ? (
                <p className="rk-campo__dica" id={`${id}-aviso`} role="status">
                  {avisoCep}
                </p>
              ) : null}
              {erro ? (
                <p className="rk-campo__erro" id={`${id}-erro`} role="alert">
                  {erro}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}