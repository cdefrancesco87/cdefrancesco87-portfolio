import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App, CAREER_START_YEAR, CONTACT_EMAIL, OWNER_NAME } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the portfolio introduction', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain(`${OWNER_NAME},`);
    expect(compiled.querySelector('.about-content p')?.textContent).toContain(
      `${new Date().getFullYear() - CAREER_START_YEAR} anni di esperienza nel campo informatico`,
    );
    expect(document.title).toBe(`Portfolio | ${OWNER_NAME}`);
    expect(
      Array.from(compiled.querySelectorAll('a[href^="mailto:"]')).map((link) =>
        link.getAttribute('href'),
      ),
    ).toEqual(Array(3).fill(`mailto:${CONTACT_EMAIL}?subject=Opportunit%C3%A0%20di%20lavoro`));
  });
});
