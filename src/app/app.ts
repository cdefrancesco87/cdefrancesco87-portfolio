import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { OWNER_NAME } from './core/config/portfolio-profile';
import { AppShell } from './layout/app-shell/app-shell';

@Component({
  host: { class: 'block min-h-screen' },
  imports: [AppShell],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  constructor(title: Title) {
    title.setTitle(`Portfolio | ${OWNER_NAME}`);
  }
}
