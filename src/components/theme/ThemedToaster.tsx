import { Toaster } from '@/components/alignui/toast';
import { useTheme } from './ThemeContext';

export function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster theme={resolved} richColors closeButton />;
}
