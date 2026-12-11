import type { ReactNode } from 'react';
import { Description } from '@radix-ui/react-dialog';
import * as AlignModal from '@/components/alignui/modal';
import * as AlignDrawer from '@/components/alignui/drawer';
import { cn } from '@/lib/utils';

type OverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function Modal({ open, onOpenChange, title, description, children, footer, wide }: OverlayProps & { wide?: boolean }) {
  return (
    <AlignModal.Root open={open} onOpenChange={onOpenChange}>
      <AlignModal.Content className={cn('fv-overlay fv-modal max-h-[90vh] overflow-hidden', wide && 'max-w-3xl')}>
        <AlignModal.Header className="fv-overlay-header" title={title} description={description || 'Preencha e confirme os dados.'} />
        <AlignModal.Body className='fv-overlay-body max-h-[65vh] overflow-y-auto scrollbar-thin'>{children}</AlignModal.Body>
        {footer && <AlignModal.Footer className='fv-overlay-footer justify-end bg-bg-weak-25'>{footer}</AlignModal.Footer>}
      </AlignModal.Content>
    </AlignModal.Root>
  );
}

export function Drawer({ open, onOpenChange, title, description, children, footer, width = 'max-w-xl' }: OverlayProps & { width?: string }) {
  return (
    <AlignDrawer.Root open={open} onOpenChange={onOpenChange}>
      <AlignDrawer.Content className={cn('fv-overlay fv-drawer overflow-hidden shadow-regular-md', width)}>
        <AlignDrawer.Header className='fv-overlay-header border-b'>
          <div className='min-w-0 flex-1'>
            <AlignDrawer.Title>{title}</AlignDrawer.Title>
            <Description className={description ? 'mt-1 text-paragraph-xs text-text-sub-600' : 'sr-only'}>{description || 'Detalhes do registro'}</Description>
          </div>
        </AlignDrawer.Header>
        <AlignDrawer.Body className='fv-overlay-body min-h-0 overflow-y-auto p-5 scrollbar-thin'>{children}</AlignDrawer.Body>
        {footer && <AlignDrawer.Footer className='fv-overlay-footer justify-end border-t bg-bg-weak-25'>{footer}</AlignDrawer.Footer>}
      </AlignDrawer.Content>
    </AlignDrawer.Root>
  );
}
