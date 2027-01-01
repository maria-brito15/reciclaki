// src/app/manifest.ts
import type { MetadataRoute } from 'next';

/**
 * Manifesto do PWA. Sem ele o navegador cria só um "atalho" para o site, que abre numa aba
 * do navegador com a barra de endereço (e o domínio da hospedagem). Com `display: standalone`
 * o app instalado abre em janela própria.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Reciclaki',
    short_name: 'Reciclaki',
    description:
      'Encontre pontos de coleta, descarte corretamente e ganhe recompensas em Belo Horizonte.',
    lang: 'pt-BR',
    start_url: '/mapa',
    scope: '/',
    display: 'standalone',
    background_color: '#f5f8f6',
    theme_color: '#f5f8f6',
    categories: ['lifestyle', 'utilities'],
    shortcuts: [
      { name: 'Registrar descarte', url: '/descartes/novo' },
      { name: 'Denunciar lixo acumulado', url: '/denuncias/nova' },
      { name: 'Recompensas', url: '/recompensas' },
    ].map((atalho) => ({
      ...atalho,
      icons: [{ src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' }],
    })),
    screenshots: [
      {
        src: '/instalar/mapa.webp',
        sizes: '780x1688',
        type: 'image/webp',
        form_factor: 'narrow',
        label: 'Mapa dos pontos de coleta',
      },
      {
        src: '/instalar/recompensas.webp',
        sizes: '780x1688',
        type: 'image/webp',
        form_factor: 'narrow',
        label: 'Recompensas para trocar pontos',
      },
      {
        src: '/instalar/painel.webp',
        sizes: '1360x850',
        type: 'image/webp',
        form_factor: 'wide',
        label: 'Painel de transparência',
      },
    ],
    icons: [
      { src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icones/icone-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
