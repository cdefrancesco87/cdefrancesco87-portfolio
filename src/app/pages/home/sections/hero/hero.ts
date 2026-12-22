import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_URL, OWNER_NAME } from '../../../../core/config/portfolio-profile';
import { OpenToWorkBadge } from '../../../../features/site-data/ui/open-to-work-badge/open-to-work-badge';
import { Button } from '../../../../shared/ui/atoms/button/button';
import { OrbitIllustration } from '../orbit-illustration/orbit-illustration';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  imports: [Button, OpenToWorkBadge, OrbitIllustration, RouterLink],
  selector: 'app-hero',
  templateUrl: './hero.html',
})
export class Hero {
  readonly ownerName = OWNER_NAME;
  readonly contactHref = CONTACT_URL;
}
