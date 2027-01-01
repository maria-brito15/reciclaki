'use client';

import { X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type TipoToast = 'sucesso' | 'erro';

interface ItemToast {
  id: number;
  tipo: TipoToast;
  mensagem: string;
}

interface ContextoToast {
  sucesso: (mensagem: string) => void;
  erro: (mensagem: string) => void;
}

const DURACAO_MS = 5000;
const Contexto = createContext<ContextoToast | null>(null);
let proximoId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemToast[]>([]);
  const temporizadores = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const remover = useCallback((id: number) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
    setItens((atuais) => atuais.filter((item) => item.id !== id));
  }, []);

  const agendar = useCallback(
    (id: number) => {
      clearTimeout(temporizadores.current.get(id));
      temporizadores.current.set(
        id,
        setTimeout(() => remover(id), DURACAO_MS),
      );
    },
    [remover],
  );

  const pausar = useCallback((id: number) => {
    clearTimeout(temporizadores.current.get(id));
  }, []);

  const adicionar = useCallback(
    (tipo: TipoToast, mensagem: string) => {
      const id = ++proximoId;

      setItens((atuais) => [...atuais, { id, tipo, mensagem }]);
      agendar(id);
    },
    [agendar],
  );

  const valor = useMemo<ContextoToast>(
    () => ({
      sucesso: (mensagem) => adicionar('sucesso', mensagem),
      erro: (mensagem) => adicionar('erro', mensagem),
    }),
    [adicionar],
  );

  function renderizar(item: ItemToast) {
    return (
      <div
        key={item.id}
        data-tipo={item.tipo}
        role={item.tipo === 'erro' ? 'alert' : undefined}
        className="rk-toast"
        onMouseEnter={() => pausar(item.id)}
        onMouseLeave={() => agendar(item.id)}
        onFocus={() => pausar(item.id)}
        onBlur={() => agendar(item.id)}
      >
        <span>{item.mensagem}</span>
        <button
          type="button"
          onClick={() => remover(item.id)}
          aria-label="Fechar aviso"
          className="rk-toast-close"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="rk-toast-container">
        <div role="status" aria-live="polite">
          {itens.filter((item) => item.tipo === 'sucesso').map(renderizar)}
        </div>
        <div>{itens.filter((item) => item.tipo === 'erro').map(renderizar)}</div>
      </div>
    </Contexto.Provider>
  );
}

export function useToast(): ContextoToast {
  const contexto = useContext(Contexto);

  if (!contexto) throw new Error('useToast deve ser usado dentro de ToastProvider.');

  return contexto;
}
