import { notFound } from 'next/navigation';

// Caminhos desconhecidos caem aqui e mostram a 404 do jogo no idioma certo (em vez da página padrão do Next).
export default function CatchAll() {
  notFound();
}
