import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { App } from './app';
import { CAREER_START_YEAR, CONTACT_EMAIL, OWNER_NAME } from './core/config/portfolio-profile';
import { SiteDataService } from './features/site-data/data-access/site-data.service';
import { SiteDataState } from './features/site-data/data-access/site-data.types';
import { Home } from './pages/home/home';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: '', component: Home }]),
        {
          provide: SiteDataService,
          useValue: {
            state: signal<SiteDataState>({
              status: 'loaded',
              data: {
                openToWork: true,
                contentful: { total: 0, items: [], includes: { entries: [], assets: [] } },
                lastUpdated: '2026-01-01T00:00:00.000Z',
              },
            }),
            state$: of<SiteDataState>({
              status: 'loaded',
              data: {
                openToWork: true,
                contentful: { total: 0, items: [], includes: { entries: [], assets: [] } },
                lastUpdated: '2026-01-01T00:00:00.000Z',
              },
            }),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the portfolio introduction', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain(`${OWNER_NAME},`);
    expect(compiled.querySelector('app-open-to-work-badge')?.textContent).toContain(
      'Disponibile da subito',
    );
    expect(compiled.querySelector('#about p')?.textContent).toContain(
      `${new Date().getFullYear() - CAREER_START_YEAR} anni di esperienza nel campo informatico`,
    );
    expect(document.title).toBe(`Portfolio | ${OWNER_NAME}`);
    expect(
      Array.from(compiled.querySelectorAll('a[href^="mailto:"]')).map((link) =>
        link.getAttribute('href'),
      ),
    ).toEqual(Array(3).fill(`mailto:${CONTACT_EMAIL}?subject=Opportunit%C3%A0%20di%20lavoro`));
  });

  it('should keep orbit labels keyboard-focusable', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('.orbit-label[tabindex="0"]')).toHaveLength(3);
    expect(compiled.querySelector('.orbit-card-description')?.textContent).toContain(
      'Esperienze digitali chiare',
    );
  });
});
