import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SectionKicker } from '../../../../shared/ui/atoms/section-kicker/section-kicker';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  imports: [RouterLink, RouterOutlet, SectionKicker],
  selector: 'app-projects-link',
  templateUrl: './projects-link.html',
})
export class ProjectsLink {}
