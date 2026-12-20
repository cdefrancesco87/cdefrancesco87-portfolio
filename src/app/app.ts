import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink, RouterOutlet } from '@angular/router';

export const OWNER_NAME = 'Claudio De Francesco';
export const CONTACT_EMAIL = 'c.defrancesco.dev@gmail.com';
export const CAREER_START_YEAR = 2016;

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  readonly ownerName = OWNER_NAME;
  readonly contactHref = `mailto:${CONTACT_EMAIL}?subject=Opportunit%C3%A0%20di%20lavoro`;
  readonly experienceYears = new Date().getFullYear() - CAREER_START_YEAR;

  constructor(title: Title) {
    title.setTitle(`Portfolio | ${OWNER_NAME}`);
  }
}
