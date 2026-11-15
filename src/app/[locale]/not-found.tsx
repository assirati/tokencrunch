import { Link } from '@/i18n/navigation';

export default function NotFound() {
  return (
    <main className="home">
      <p className="mono" style={{ color: 'var(--red-2)' }}>
        &gt; 404 · TOKEN DESCONHECIDO
      </p>
      <Link className="btn btn-primary" href="/">
        TokenCrunch
      </Link>
    </main>
  );
}
