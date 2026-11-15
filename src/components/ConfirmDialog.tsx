'use client';

import { useEffect, useRef } from 'react';

/** Confirmação do próprio jogo (nada de `confirm()` do navegador). O foco começa em "Cancelar". */
export function ConfirmDialog(p: {
  title: string;
  body: string;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const { onCancel } = p;
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="overlay" onClick={p.onCancel} role="presentation">
      <section
        className="panel"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title">{p.title}</h2>
        <p id="confirm-body">{p.body}</p>
        <div className="panel-actions">
          <button ref={cancelRef} type="button" className="btn" onClick={p.onCancel}>
            {p.cancel}
          </button>
          <button type="button" className="btn btn-danger" onClick={p.onConfirm}>
            {p.confirm}
          </button>
        </div>
      </section>
    </div>
  );
}
