import { ChangeDetectionStrategy, Component } from '@angular/core';
import { getExperienceYears } from '../../../../core/config/portfolio-profile';
import { ContentfulContent } from '../../../../features/site-data/ui/contentful-content/contentful-content';
import { SectionKicker } from '../../../../shared/ui/atoms/section-kicker/section-kicker';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  imports: [ContentfulContent, SectionKicker],
  selector: 'app-about',
  templateUrl: './about.html',
})
export class About {
  readonly experienceYears = getExperienceYears();
}
