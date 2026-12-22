import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CONTACT_URL, OWNER_NAME } from '../../core/config/portfolio-profile';
import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  it('credits the owner and links home and to the contact email', () => {
    TestBed.configureTestingModule({
      imports: [SiteFooter],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(SiteFooter);
    fixture.detectChanges();

    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');
    expect(footer?.textContent).toContain(`Progettato e sviluppato da ${OWNER_NAME}.`);
    const links = Array.from(footer?.querySelectorAll('a') ?? []).map((link) => [
      link.textContent?.trim(),
      link.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['portfolio.', '/'],
      ['Parliamone ↗', CONTACT_URL],
    ]);
  });
});
