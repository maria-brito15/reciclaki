'use client';

import { useSearchParams } from 'next/navigation';
import { DetalhePonto } from '@/components/pontos/DetalhePonto';
import { EditarPonto } from '@/components/pontos/EditarPonto';

export const DetalhePontoPorId = () => <DetalhePonto id={useSearchParams().get('id') ?? ''} />;
export const EditarPontoPorId = () => <EditarPonto id={useSearchParams().get('id') ?? ''} />;
