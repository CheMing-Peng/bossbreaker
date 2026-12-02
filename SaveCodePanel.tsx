import { useEffect, useRef, useState } from 'react';
import { decodeSaveCode, encodeSaveCode, type PortableSave } from './saveCode';

interface Props {
  save: PortableSave;
  isGM: boolean;
  onRestore: (save: PortableSave) => void;
  onClose: () => void;
}

const buttonClass = 'menu-target w-full py-3 px-4 bg-[#203b59] hover:bg-[#2d4b6c] text-white font-bold rounded-lg';
const fieldClass = 'w-full rounded-lg border border-slate-500 bg-slate-950 px-3 py-2 text-white';

export default function SaveCodePanel({ save, isGM, onRestore, onClose }: Props) {
  const [input, setInput] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<ReturnType<typeof decodeSaveCode> | null>(null);
  const manualField = useRef<HTMLInputElement>(null);
  const importField = useRef<HTMLTextAreaElement>(null);
  const returnToInput = useRef(false);

  useEffect(() => {
    if (manualCode) {
      manualField.current?.focus();
      manualField.current?.select();
    }
  }, [manualCode]);

  useEffect(() => {
    if (!pending && returnToInput.current) {
      returnToInput.current = false;
      importField.current?.focus();
    }
  }, [pending]);

  async function copyCurrentSave(targetIsGM: boolean) {
    setError('');
    setMessage('');
    setManualCode('');
    let code: string;
    try {
      code = encodeSaveCode(save, targetIsGM);
    } catch (error) {
      setError(error instanceof Error ? error.message : '無法產生存檔碼。');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setMessage(isGM && !targetIsGM ? '已複製一般模式存檔碼' : '已複製存檔碼');
    } catch {
      setManualCode(code);
      setMessage('瀏覽器未允許自動複製，請複製下方已選取的存檔碼。');
    }
  }

  return (
    <div className="menu-dialog-overlay absolute inset-0 bg-slate-950/80 backdrop-blur-md allow-scroll-y">
      <div className="menu-frame story-review-panel w-full max-w-[420px] text-left space-y-4">
        <h3 className="text-xl font-bold text-white">{pending ? '覆蓋目前進度？' : '存檔碼'}</h3>
        {pending ? (
          <>
            <p className="text-slate-200">備份時間 {pending.savedAt.toLocaleString('zh-TW')}</p>
            <p className="text-slate-200">觀測粒子 {pending.save.diamonds.toLocaleString()} · 已解鎖 {Object.values<number>(pending.save.collection).filter(cards => cards > 0).length} 名角色</p>
            <p className="text-slate-200">匯入後會以備份的觀測粒子、角色、突破及教學進度覆蓋目前進度。</p>
            {error && <p role="alert" className="text-rose-300">{error}</p>}
            <button type="button" className={buttonClass} onClick={() => {
              try {
                onRestore(pending.save);
                setPending(null);
                setInput('');
                setError('');
                setMessage('已匯入存檔');
              } catch {
                setError('瀏覽器無法儲存進度，請確認已允許網站儲存資料。');
              }
            }}>確認覆蓋</button>
            <button type="button" autoFocus className={buttonClass} onClick={() => {
              returnToInput.current = true;
              setPending(null);
              setError('');
            }}>取消覆蓋</button>
          </>
        ) : (
          <>
            <button type="button" className={buttonClass} onClick={() => copyCurrentSave(isGM)}>
              {isGM ? '複製 GM 存檔碼' : '複製當前存檔碼'}
            </button>
            {isGM && <button type="button" className={buttonClass} onClick={() => copyCurrentSave(false)}>複製一般模式存檔碼</button>}
            <p role="status" className={message ? 'text-cyan-200' : 'sr-only'}>{message}</p>
            {manualCode && <input ref={manualField} readOnly value={manualCode} className={fieldClass} aria-label="可手動複製的存檔碼" />}
            <form className="space-y-3" onSubmit={event => {
              event.preventDefault();
              setMessage('');
              setError('');
              try {
                setPending(decodeSaveCode(input, isGM));
              } catch (error) {
                setError(error instanceof Error ? error.message : '存檔碼有誤。');
              }
            }}>
              <label htmlFor="save-code-input" className="block text-slate-200">貼上存檔碼</label>
              <textarea ref={importField} id="save-code-input" className={fieldClass} value={input} onChange={event => {
                setInput(event.target.value);
                setError('');
              }} rows={2} maxLength={256} autoCapitalize="off" autoComplete="off" spellCheck={false} />
              {error && <p role="alert" className="text-rose-300">{error}</p>}
              <button type="submit" disabled={!input.trim()} className={buttonClass + ' disabled:opacity-50'}>確認</button>
            </form>
            <button type="button" onClick={onClose} className={buttonClass}>關閉</button>
          </>
        )}
      </div>
    </div>
  );
}
