import {
  ChartColumn,
  Gauge,
  Gift,
  House,
  Lightbulb,
  LogIn,
  MapPin,
  Package,
  Recycle,
  ShieldAlert,
  Ticket,
  Truck,
  UserRound,
} from 'lucide-react';
import type { IconeNav } from '@/lib/navegacao';

const ICONES = {
  inicio: House,
  reciclar: Recycle,
  impacto: ChartColumn,
  perfil: UserRound,
  materiais: Package,
  recompensas: Gift,
  entrar: LogIn,
  denuncias: ShieldAlert,
  sugestoes: Lightbulb,
  pontos: MapPin,
  ocupacao: Gauge,
  recolhimentos: Truck,
  resgates: Ticket,
} satisfies Record<IconeNav, unknown>;

export function IconeDeNav({ nome }: { nome: IconeNav }) {
  const Icone = ICONES[nome];

  return <Icone size={22} strokeWidth={1.9} aria-hidden="true" />;
}
