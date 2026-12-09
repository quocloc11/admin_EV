import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';

const ConfirmContext = createContext(null);

export function useConfirm() {
  return useContext(ConfirmContext);
}

export default function ConfirmProvider({ children }) {
  const dialog = useRef(null);
  const pending = useRef(null);
  const [options, setOptions] = useState(null);

  useEffect(() => {
    if (options && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [options]);

  function ask(next) {
    if (pending.current) return Promise.resolve(false);
    return new Promise(resolve => {
      pending.current = resolve;
      setOptions(next);
    });
  }

  function close() {
    const resolve = pending.current;
    pending.current = null;
    setOptions(null);
    resolve?.(dialog.current?.returnValue === 'confirm');
  }

  return <ConfirmContext.Provider value={ask}>
    {children}
    <dialog ref={dialog} onClose={close} onCancel={event => {
      event.preventDefault();
      dialog.current.close('cancel');
    }} aria-labelledby="confirm-action-title" aria-describedby="confirm-action-description"
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-950 shadow-xl backdrop:bg-slate-950/55">
      {options && <form method="dialog" className="space-y-4 p-5 sm:p-6">
        <div className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-800">
          <CircleAlert size={21} aria-hidden="true" />
        </div>
        <div>
          <h2 id="confirm-action-title" className="text-lg font-bold">{options.title}</h2>
          <p id="confirm-action-description" className="mt-2 break-words text-sm leading-relaxed text-slate-600">{options.description}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="submit" value="cancel" autoFocus className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Quay lại</button>
          <button type="submit" value="confirm" className={`rounded-lg px-3 py-2 text-sm font-semibold text-white ${options.danger ? 'bg-rose-700 hover:bg-rose-800' : 'bg-teal-700 hover:bg-teal-800'}`}>
            {options.confirmLabel || 'Xác nhận'}
          </button>
        </div>
      </form>}
    </dialog>
  </ConfirmContext.Provider>;
}
