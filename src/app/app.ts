import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CONTACT_URL, getExperienceYears, OWNER_NAME } from './core/config/portfolio-profile';
import { Button } from './shared/ui/atoms/button/button';
import { SectionKicker } from './shared/ui/atoms/section-kicker/section-kicker';
import { ContentfulContent } from './site-data/contentful-content.component';
import { OpenToWorkBadge } from './site-data/open-to-work-badge.component';

@Component({
  host: { class: 'block min-h-screen' },
  imports: [Button, ContentfulContent, OpenToWorkBadge, RouterLink, RouterOutlet, SectionKicker],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  readonly ownerName = OWNER_NAME;
  readonly contactHref = CONTACT_URL;
  readonly experienceYears = getExperienceYears();

  constructor(title: Title) {
    title.setTitle(`Portfolio | ${OWNER_NAME}`);
  }
}
