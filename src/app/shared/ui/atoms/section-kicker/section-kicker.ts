import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block text-kicker font-bold tracking-[0.13em] text-text-muted' },
  selector: 'app-section-kicker',
  template: '<ng-content />',
})
export class SectionKicker {}
