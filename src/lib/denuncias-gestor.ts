// src/lib/denuncias-gestor.ts
import { ehApiErro } from './fetcher';

export const LIMITE_LISTA_DENUNCIAS = 10;

export const MENSAGEM_FOTO_OBRIGATORIA =
  'A foto de comprovação é obrigatória para resolver a denúncia.';

export interface ErroAvanco {
  mensagem: string;

  conflito: boolean;

  manterDialogo: boolean;
}

export function descreverErroAvanco(erro: unknown): ErroAvanco {
  if (!ehApiErro(erro)) {
    return {
      mensagem: 'Não foi possível atualizar a denúncia. Tente novamente.',
      conflito: false,
      manterDialogo: true,
    };
  }
  if (erro.status === 403 || erro.codigo === 'PERFIL_NAO_PERMITIDO') {
    return {
      mensagem: 'Você não tem permissão para atualizar denúncias.',
      conflito: false,
      manterDialogo: false,
    };
  }
  if (erro.status === 409 || erro.codigo === 'TRANSICAO_INVALIDA') {
    return {
      mensagem:
        'Esta denúncia já foi atualizada por outra pessoa. A situação exibida foi recarregada.',
      conflito: true,
      manterDialogo: false,
    };
  }
  if (erro.status === 422 || erro.codigo === 'FOTO_OBRIGATORIA') {
    return {
      mensagem: 'Envie a foto de comprovação para resolver a denúncia.',
      conflito: false,
      manterDialogo: true,
    };
  }
  if (erro.status === 404 || erro.codigo === 'NAO_ENCONTRADO') {
    return { mensagem: 'Denúncia não encontrada.', conflito: false, manterDialogo: false };
  }
  if (erro.status === 400 || erro.codigo === 'VALIDACAO') {
    return {
      mensagem: erro.campos.fotoUrl ?? erro.message,
      conflito: false,
      manterDialogo: true,
    };
  }

  return {
    mensagem: 'Não foi possível atualizar a denúncia. Tente novamente.',
    conflito: false,
    manterDialogo: true,
  };
}

export function montarQueryRetorno(situacao: string | null, pagina: number): string {
  const query = new URLSearchParams();

  if (situacao) query.set('situacao', situacao);
  if (pagina > 1) query.set('pagina', String(pagina));

  const texto = query.toString();

  return texto ? `?${texto}` : '';
}
