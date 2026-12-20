import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SiteDataService } from './site-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-open-to-work-badge',
  styleUrl: './open-to-work-badge.component.css',
  templateUrl: './open-to-work-badge.component.html',
})
export class OpenToWorkBadge {
  private readonly siteData = inject(SiteDataService);

  readonly visible = computed(() => {
    const state = this.siteData.state();
    return state.status === 'loaded' ? state.data.openToWork : false;
  });
}
