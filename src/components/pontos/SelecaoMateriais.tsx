'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Material } from '@/types/api';
import type { Erros, MaterialRascunho } from './rascunho';

interface SelecaoMateriaisProps {
  catalogo: Material[];
  materiais: MaterialRascunho[];
  erros: Erros;
  aoMudar: (materiais: MaterialRascunho[]) => void;
}

/** Materiais aceitos: marca cada material e define a capacidade (kg) dele no ponto. */
export function SelecaoMateriais({ catalogo, materiais, erros, aoMudar }: SelecaoMateriaisProps) {
  const escolhidos = new Map(materiais.map((m) => [m.tipoMaterialId, m]));
  const aceitaPerigosos = catalogo.some((m) => m.perigoso && escolhidos.has(m.id));

  function alternar(id: string, marcado: boolean) {
    aoMudar(
      marcado
        ? [...materiais, { tipoMaterialId: id, capacidadeMaximaKg: '' }]
        : materiais.filter((m) => m.tipoMaterialId !== id),
    );
  }

  function alterarCapacidade(id: string, valor: string) {
    aoMudar(materiais.map((m) => (m.tipoMaterialId === id ? { ...m, capacidadeMaximaKg: valor } : m)));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Materiais aceitos *</CardTitle>
        <CardDescription>
          Marque cada material e informe quanto o ponto comporta (em kg). O peso já acumulado não é
          alterado por esta tela.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="rk-lista">
          {catalogo.map((material, indice) => {
            const escolhido = escolhidos.get(material.id);
            const caminho = `materiaisAceitos.${materiais.findIndex((m) => m.tipoMaterialId === material.id)}`;
            const erroCapacidade = escolhido ? erros[`${caminho}.capacidadeMaximaKg`] : undefined;
            const erroMaterial = escolhido ? erros[`${caminho}.tipoMaterialId`] : undefined;
            const mensagem = erroCapacidade ?? erroMaterial;

            return (
              <li key={material.id}>
                <label className="rk-check">
                  <input
                    className="rk-checkbox"
                    type="checkbox"
                    checked={Boolean(escolhido)}
                    onChange={(e) => alternar(material.id, e.target.checked)}
                  />
                  {material.nome}
                  {material.perigoso ? <Badge variante="alerta">Perigoso</Badge> : null}
                </label>
                {escolhido ? (
                  <div className="rk-campo">
                    <Label htmlFor={`material-${indice}-capacidade`}>
                      Capacidade de {material.nome} (kg)
                    </Label>
                    <Input
                      id={`material-${indice}-capacidade`}
                      inputMode="decimal"
                      placeholder="Capacidade (kg)"
                      value={escolhido.capacidadeMaximaKg}
                      aria-invalid={Boolean(erroCapacidade)}
                      aria-describedby={mensagem ? `material-${indice}-erro` : undefined}
                      onChange={(e) => alterarCapacidade(material.id, e.target.value)}
                    />
                    {mensagem ? (
                      <p className="rk-campo__erro" id={`material-${indice}-erro`} role="alert">
                        {mensagem}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        {erros.materiaisAceitos ? (
          <p className="rk-campo__erro" role="alert">
            {erros.materiaisAceitos}
          </p>
        ) : null}
        <p>
          Aceita materiais perigosos: <strong>{aceitaPerigosos ? 'sim' : 'não'}</strong> (definido
          automaticamente pelos materiais escolhidos).
        </p>
      </CardContent>
    </Card>
  );
}
