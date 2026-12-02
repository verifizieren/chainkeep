import type { CSSProperties } from 'react';
import { CircleCheckIcon, TriangleAlertIcon } from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    position="top-center"
    duration={1800}
    visibleToasts={1}
    icons={{
      success: <CircleCheckIcon className="size-4" />,
      warning: <TriangleAlertIcon className="size-4" />,
    }}
    style={
      {
        '--width': '320px',
        '--normal-bg': 'var(--color-ink)',
        '--normal-text': '#ffffff',
        '--normal-border': 'transparent',
        '--border-radius': '18px',
        fontFamily: 'var(--font-sans)',
      } as CSSProperties
    }
    {...props}
  />
);

export { Toaster };
