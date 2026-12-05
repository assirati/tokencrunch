import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('common');
  return (
    <main className="home">
      <p className="mono" style={{ color: 'var(--red-2)' }}>
        &gt; {t('notFound')}
      </p>
      <Link className="btn btn-primary" href="/">
        TokenCrunch
      </Link>
    </main>
  );
}
