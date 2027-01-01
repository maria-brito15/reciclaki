import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EstadoErroProps {
  titulo?: string;
  mensagem?: string;
  aoTentarDeNovo?: () => void;
  /** Use 1 quando o estado ocupa a página inteira (não há outro título). */
  nivel?: 1 | 2;
}

export function EstadoErro({
  titulo = 'Não foi possível carregar',
  mensagem = 'Não foi possível concluir agora. Tente novamente.',
  aoTentarDeNovo,
  nivel = 2,
}: EstadoErroProps) {
  const Titulo = nivel === 1 ? 'h1' : 'h2';

  return (
    <div className="rk-estado-erro" role="alert">
      <TriangleAlert size={28} aria-hidden="true" />
      <div>
        <Titulo>{titulo}</Titulo>
        <p>{mensagem}</p>
        {aoTentarDeNovo ? (
          <Button variante="contorno" onClick={aoTentarDeNovo}>
            Tentar de novo
          </Button>
        ) : null}
      </div>
    </div>
  );
}
