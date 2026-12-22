import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_URL } from '../../core/config/portfolio-profile';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  imports: [RouterLink],
  selector: 'app-site-header',
  templateUrl: './site-header.html',
})
export class SiteHeader {
  readonly contactHref = CONTACT_URL;
}
