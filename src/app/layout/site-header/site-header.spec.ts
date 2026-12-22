import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CONTACT_URL } from '../../core/config/portfolio-profile';
import { SiteHeader } from './site-header';

describe('SiteHeader', () => {
  it('links home, to the About anchor, to the projects and to the contact email', () => {
    TestBed.configureTestingModule({
      imports: [SiteHeader],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(SiteHeader);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('a[aria-label="Torna all\'inizio"]')?.getAttribute('href')).toBe(
      '/',
    );
    const navLinks = Array.from(
      element.querySelectorAll('nav[aria-label="Navigazione principale"] a'),
    ).map((link) => [link.textContent?.trim(), link.getAttribute('href')]);
    expect(navLinks).toEqual([
      ['Chi sono', '/#about'],
      ['Progetti', '/projects'],
      ['Contattami ↗', CONTACT_URL],
    ]);
  });
});
