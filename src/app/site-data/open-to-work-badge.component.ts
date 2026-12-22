import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SiteDataService } from './site-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe],
  host: { class: 'contents' },
  selector: 'app-open-to-work-badge',
  styleUrl: './open-to-work-badge.component.css',
  templateUrl: './open-to-work-badge.component.html',
})
export class OpenToWorkBadge {
  readonly state$ = inject(SiteDataService).state$;
}
