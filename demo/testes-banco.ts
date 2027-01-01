// Desvia as chamadas ao RESTHeart para o banco da demonstração: a suíte do app roda sobre ele.
import { BancoDaDemonstracao } from './src/demo/banco';

const banco = new BancoDaDemonstracao();
const fetchDaRede = globalThis.fetch;

globalThis.fetch = (entrada, init) => {
  const url = entrada instanceof Request ? entrada.url : String(entrada);

  return url.startsWith(process.env.RESTHEART_URL!)
    ? banco.atender(url, init)
    : fetchDaRede(entrada, init);
};
