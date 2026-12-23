import { useEffect, useRef, useState } from 'react';

interface Question {
  message: string;
  action: string;
  resolve: (yes: boolean) => void;
}

let ask: (question: Question) => void = () => {};

/** window.confirm, but in the app's own skin and with buttons a thumb can hit. */
export const confirmFirst = (message: string, action = 'Delete') =>
  new Promise<boolean>((resolve) => ask({ message, action, resolve }));

/** Rendered once, by App. */
export function ConfirmHost() {
  const [question, setQuestion] = useState<Question | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ask = setQuestion;
  }, []);

  useEffect(() => {
    if (question !== null) {
      ref.current?.showModal();
    }
  }, [question]);

  function answer(yes: boolean) {
    question?.resolve(yes);
    ref.current?.close();
    setQuestion(null);
  }

  return (
    <dialog
      ref={ref}
      className="confirm"
      onCancel={(e) => {
        e.preventDefault();
        answer(false);
      }}
    >
      <p>{question?.message}</p>

      <div className="actions">
        {/* First, so it is what Enter presses. */}
        <button type="button" className="ghost" onClick={() => answer(false)}>
          Keep it
        </button>
        <button type="button" className="danger solid" onClick={() => answer(true)}>
          {question?.action}
        </button>
      </div>
    </dialog>
  );
}
