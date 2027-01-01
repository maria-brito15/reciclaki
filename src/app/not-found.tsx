// src/app/not-found.tsx
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { LinkBotao } from '@/components/ui/link-botao';

export default function NaoEncontrado() {
  return (
    <EstadoVazio
      nivel={1}
      titulo="Página não encontrada"
      mensagem="O endereço que você tentou abrir não existe ou foi removido."
      acao={<LinkBotao variante="primario" href="/mapa">Voltar ao mapa</LinkBotao>}
    />
  );
}
