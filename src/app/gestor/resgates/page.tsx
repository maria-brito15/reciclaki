// src/app/gestor/resgates/page.tsx
'use client';

import { PageHeader } from '@/components/ui/page-header';
import { ValidarCodigo } from '@/components/resgates/ValidarCodigo';

export default function GestorResgatesPage() {
  return (
    <section>
      <PageHeader
        titulo="Validar resgate"
        descricao="Informe o código apresentado pelo cidadão ou catador para conferir e validar a entrega."
      />
      <ValidarCodigo />
    </section>
  );
}
