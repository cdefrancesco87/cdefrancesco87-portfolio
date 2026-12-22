import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_URL, OWNER_NAME } from '../../core/config/portfolio-profile';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  imports: [RouterLink],
  selector: 'app-site-footer',
  templateUrl: './site-footer.html',
})
export class SiteFooter {
  readonly ownerName = OWNER_NAME;
  readonly contactHref = CONTACT_URL;
}
