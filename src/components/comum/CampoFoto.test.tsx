// @vitest-environment jsdom
import '@/test/dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CampoFoto } from './CampoFoto';

// O jsdom não decodifica imagens: a compressão falha e o envio segue com o arquivo original.
vi.mock('browser-image-compression', () => ({ default: () => Promise.reject(new Error('jsdom')) }));

// Prévia da foto: o object URL é fixo, porque o jsdom não implementa a API.
URL.createObjectURL = () => 'blob:previa';
URL.revokeObjectURL = () => {};

function montar(ui: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
}

describe('CampoFoto', () => {
  it('oferece câmera e galeria separadas: só a câmera usa capture', () => {
    montar(<CampoFoto rotulo="Foto do comprovante" obrigatoria aoMudar={() => {}} />);

    expect(screen.getByTestId('campo-foto-camera')).toHaveAttribute('capture', 'environment');
    expect(screen.getByTestId('campo-foto')).not.toHaveAttribute('capture');
    expect(screen.getByText('Tirar foto')).toBeInTheDocument();
    expect(screen.getByText('Escolher da galeria')).toBeInTheDocument();
  });

  it('galeria e câmera existem também quando a foto é opcional', () => {
    montar(<CampoFoto rotulo="Foto opcional" aoMudar={() => {}} />);

    expect(screen.getByTestId('campo-foto')).not.toHaveAttribute('capture');
    expect(screen.getByTestId('campo-foto-camera')).toBeInTheDocument();
  });

  it('dois campos na mesma tela não compartilham ids', () => {
    montar(
      <>
        <CampoFoto rotulo="Foto A" aoMudar={() => {}} />
        <CampoFoto rotulo="Foto B" aoMudar={() => {}} />
      </>,
    );

    const [a, b] = screen.getAllByTestId('campo-foto');

    expect(a.id).not.toBe('');
    expect(a.id).not.toBe(b.id);
  });

  it('aceita só JPEG, PNG e WebP', () => {
    montar(<CampoFoto aoMudar={() => {}} />);

    for (const id of ['campo-foto', 'campo-foto-camera']) {
      expect(screen.getByTestId(id)).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    }
  });

  it('mostra o erro de validação ligado ao campo', () => {
    montar(<CampoFoto rotulo="Foto" erro="A foto é obrigatória." aoMudar={() => {}} />);

    expect(screen.getByTestId('campo-foto')).toHaveAccessibleDescription(/A foto é obrigatória\./);
  });

  it('com foto: oferece remover e mantém a galeria disponível', () => {
    montar(<CampoFoto valor="https://x.test/a.jpg" aoMudar={() => {}} />);

    expect(screen.getByRole('button', { name: 'Remover foto' })).toBeInTheDocument();
    expect(screen.getByText('Escolher da galeria')).toBeInTheDocument();
  });
});

describe('CampoFoto — envio', () => {
  it('recusa arquivo que não é imagem aceita, sem chamar a API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const aoMudar = vi.fn();

    montar(<CampoFoto aoMudar={aoMudar} />);

    const pdf = new File(['x'], 'doc.pdf', { type: 'application/pdf' });

    fireEvent.change(screen.getByTestId('campo-foto'), { target: { files: [pdf] } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Envie uma imagem JPG, PNG ou WebP.');
    expect(aoMudar).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('envia a foto escolhida (galeria ou câmera) e avisa o sucesso', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ url: 'https://x.test/f.png' })));
    const aoMudar = vi.fn();

    montar(<CampoFoto aoMudar={aoMudar} />);

    const imagem = new File([new Uint8Array(10)], 'foto.png', { type: 'image/png' });

    fireEvent.change(screen.getByTestId('campo-foto-camera'), { target: { files: [imagem] } });

    await waitFor(() => expect(aoMudar).toHaveBeenCalledWith('https://x.test/f.png'));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    fetchSpy.mockRestore();
  });
});
