import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

interface HeaderProps {
  title?: string;
  back?: boolean;
  actions?: ComponentChildren;
}

export function Header({ title, back, actions }: HeaderProps) {
  return (
    <header class="header">
      {back && (
        <button type="button" class="btn btn--icon header__back" aria-label="Back">
          <Icon name="back" />
        </button>
      )}
      <h1 class="header__title">{title}</h1>
      {actions}
    </header>
  );
}

interface ScreenProps {
  header?: ComponentChildren;
  footer?: ComponentChildren;
  children: ComponentChildren;
}

/** One popup screen: optional header, scrolling body, pinned footer. */
export function Screen({ header, footer, children }: ScreenProps) {
  return (
    <div class="screen">
      {header}
      <div class="screen__body">{children}</div>
      {footer && <div class="screen__footer">{footer}</div>}
    </div>
  );
}

/** "Step 2 of 6" above onboarding titles; onboarding is a real sequence. */
export function Step({ n }: { n: number }) {
  return <p class="step">Step {n} of 6</p>;
}
