// O pedaço de "next/server" que o app usa, sobre o que o navegador oferece.

/** O navegador esconde Set-Cookie e Cookie das respostas e requisições; um Headers próprio, não. */
export class NextResponse extends Response {
  private readonly proprios: Headers;

  constructor(corpo?: BodyInit | null, init?: ResponseInit) {
    super(corpo, init);
    this.proprios = new Headers(init?.headers);
  }

  override get headers(): Headers {
    return this.proprios ?? super.headers;
  }

  static override json(corpo: unknown, init?: ResponseInit): NextResponse {
    const headers = new Headers(init?.headers);

    headers.set('Content-Type', 'application/json');

    return new NextResponse(JSON.stringify(corpo), { ...init, headers });
  }

  static override redirect(url: string | URL): NextResponse {
    return new NextResponse(null, { status: 307, headers: { Location: String(url) } });
  }

  static next(): NextResponse {
    return new NextResponse(null);
  }
}

class UrlDaPagina extends URL {
  clone(): UrlDaPagina {
    return new UrlDaPagina(this);
  }
}

export class NextRequest {
  readonly nextUrl: UrlDaPagina;

  constructor(
    url: string,
    private readonly biscoitos: Record<string, string>,
  ) {
    this.nextUrl = new UrlDaPagina(url);
  }

  get cookies() {
    return {
      get: (nome: string) =>
        nome in this.biscoitos ? { value: this.biscoitos[nome] } : undefined,
    };
  }
}
