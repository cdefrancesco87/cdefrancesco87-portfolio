import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { OWNER_NAME } from './core/config/portfolio-profile';
import { SiteFooter } from './layout/site-footer/site-footer';
import { SiteHeader } from './layout/site-header/site-header';
import { Home } from './pages/home/home';

@Component({
  host: { class: 'block min-h-screen' },
  imports: [Home, SiteFooter, SiteHeader],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  constructor(title: Title) {
    title.setTitle(`Portfolio | ${OWNER_NAME}`);
  }
}
