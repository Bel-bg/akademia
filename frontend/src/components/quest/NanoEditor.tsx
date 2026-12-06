import { useEffect, useRef, useState } from 'react';

export function NanoEditor({
  path,
  initialContent,
  onSave,
  onClose,
}: {
  path: string;
  initialContent: string;
  onSave: (path: string, content: string) => string | null;
  onClose: () => void;
}) {
  const [content, setContent] = useState(initialContent);
  const [savedContent, setSavedContent] = useState(initialContent);
  const [status, setStatus] = useState('');
  const [confirmExit, setConfirmExit] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const dirty = content !== savedContent;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    editor.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  const save = (closeAfterSave = false) => {
    const error = onSave(path, content);
    if (error) {
      setStatus(error);
      return;
    }
    setSavedContent(content);
    setStatus('Fichier enregistré');
    setConfirmExit(false);
    if (closeAfterSave) onClose();
  };

  const requestExit = () => {
    if (dirty) setConfirmExit(true);
    else onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-2 sm:p-6" role="dialog" aria-modal="true" aria-label={`Éditeur nano : ${path}`}>
      <div className="relative flex h-[min(90vh,760px)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-600 bg-[#141B2D] font-mono text-sm text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-3 bg-[#26334b] px-3 py-2 text-xs sm:px-5">
          <strong className="shrink-0">nano</strong>
          <span className="min-w-0 truncate text-center" title={path}>{path}{dirty ? ' *' : ''}</span>
          <button type="button" className="rounded px-2 py-1 text-slate-200 hover:bg-white/10" onClick={requestExit} aria-label="Fermer nano">✕</button>
        </div>
        <textarea
          ref={editor}
          value={content}
          onChange={(event) => { setContent(event.target.value); setStatus(''); }}
          onKeyDown={(event) => {
            const modifier = event.ctrlKey || event.metaKey;
            if (modifier && event.key.toLowerCase() === 'o') {
              event.preventDefault();
              save();
            } else if (modifier && event.key.toLowerCase() === 's') {
              event.preventDefault();
              save();
            } else if (modifier && event.key.toLowerCase() === 'x') {
              event.preventDefault();
              requestExit();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              requestExit();
            }
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Contenu du fichier"
          className="min-h-0 flex-1 resize-none bg-[#141B2D] p-3 leading-6 text-slate-100 outline-none sm:p-5"
          placeholder="#!/bin/bash"
        />
        <div className="flex min-h-9 items-center justify-between gap-3 bg-[#26334b] px-3 text-[11px] text-slate-300 sm:px-5">
          <span aria-live="polite">{status || 'Éditeur de texte'}</span>
          <span>{content.split('\n').length} ligne(s)</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 bg-[#101827] px-3 py-2 sm:px-5">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => save()} className="rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600">
              <span className="hidden sm:inline">^O </span>Enregistrer
            </button>
            <button type="button" onClick={requestExit} className="rounded bg-slate-700 px-3 py-2 text-xs font-bold text-white hover:bg-slate-600">
              <span className="hidden sm:inline">^X </span>Quitter
            </button>
          </div>
          <span className="hidden text-[11px] text-slate-400 sm:inline">Ctrl+O enregistrer · Ctrl+X quitter</span>
        </div>

        {confirmExit && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 p-4" role="alertdialog" aria-modal="true" aria-label="Modifications non enregistrées">
            <div className="w-full max-w-sm rounded-xl border border-slate-600 bg-[#202b40] p-4 shadow-xl">
              <p className="mb-4 font-sans font-bold">Modifications non enregistrées. Que veux-tu faire ?</p>
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setConfirmExit(false)} className="rounded px-3 py-2 text-xs hover:bg-white/10">Continuer</button>
                <button type="button" onClick={onClose} className="rounded bg-red-800 px-3 py-2 text-xs font-bold hover:bg-red-700">Quitter sans enregistrer</button>
                <button type="button" onClick={() => save(true)} className="rounded bg-emerald-700 px-3 py-2 text-xs font-bold hover:bg-emerald-600">Enregistrer et quitter</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
