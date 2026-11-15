'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { clearProgress } from '@/lib/progress';
import { ConfirmDialog } from './ConfirmDialog';

/** "Recomeçar do zero": apaga todo o progresso deste navegador, depois de confirmar. */
export function RestartButton() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm btn-quiet" onClick={() => setOpen(true)}>
        {t('home.restart')}
      </button>
      {open && (
        <ConfirmDialog
          title={t('restart.title')}
          body={t('restart.body')}
          confirm={t('restart.confirm')}
          cancel={t('common.cancel')}
          onCancel={close}
          onConfirm={() => {
            clearProgress();
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
