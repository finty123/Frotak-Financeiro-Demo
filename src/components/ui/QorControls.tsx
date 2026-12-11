import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { RiCloseLine } from '@remixicon/react';

export const QIconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string }>(function QIconButton({ label, children, className = '', ...props }, ref) {
  return <button ref={ref} type="button" className={`q-icon ${className}`} aria-label={label} title={label} {...props}>{children}</button>;
});

export function QDialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children: ReactNode }) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal>
    <Dialog.Overlay className="q-backdrop" />
    <Dialog.Content className="q-dialog q-theme">
      <div className="q-dialog-heading"><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild><QIconButton label="Fechar"><RiCloseLine /></QIconButton></Dialog.Close></div>
      <Dialog.Description className="q-muted">{description}</Dialog.Description>
      <div className="q-dialog-body">{children}</div>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}
