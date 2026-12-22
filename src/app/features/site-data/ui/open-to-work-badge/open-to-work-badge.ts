import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SiteDataService } from '../../data-access/site-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe],
  host: { class: 'contents' },
  selector: 'app-open-to-work-badge',
  styleUrl: './open-to-work-badge.css',
  templateUrl: './open-to-work-badge.html',
})
export class OpenToWorkBadge {
  readonly state$ = inject(SiteDataService).state$;
}
