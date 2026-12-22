import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-text text-text-inverse hover:bg-accent',
  secondary: 'border border-border text-text',
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'inline-flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-full px-5 text-control font-[650] transition-[translate,background] duration-160 ease-standard hover:-translate-y-0.5',
    '[class]': 'variantClasses()',
  },
  selector: 'a[appButton], button[appButton]',
  template: '<ng-content />',
})
export class Button {
  readonly variant = input.required<ButtonVariant>();

  protected readonly variantClasses = computed(() => VARIANT_CLASSES[this.variant()]);
}
