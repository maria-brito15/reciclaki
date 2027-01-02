/** Endereço da demonstração em português; a versão em inglês fica em /en. */
export const RAIZ = process.env.NEXT_PUBLIC_DEMO_RAIZ ?? '';
export const EM_INGLES = process.env.NEXT_PUBLIC_DEMO_IDIOMA === 'en';

/** Cada idioma guarda os próprios dados e a própria sessão no navegador. */
export const SUFIXO = EM_INGLES ? '-en' : '';
