import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useText } from "../i18n";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const t = useText();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="title">
      <div className="row">
        <h2 id="title">{title}</h2>
        <button aria-label={t.close} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
