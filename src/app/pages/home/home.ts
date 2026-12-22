import { ChangeDetectionStrategy, Component } from '@angular/core';
import { About } from './sections/about/about';
import { Hero } from './sections/hero/hero';
import { ProjectsLink } from './sections/projects-link/projects-link';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  imports: [About, Hero, ProjectsLink],
  selector: 'app-home',
  templateUrl: './home.html',
})
export class Home {}
