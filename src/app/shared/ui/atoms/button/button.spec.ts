import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { Button, ButtonVariant } from './button';

@Component({
  imports: [Button, RouterLink],
  template: `
    <a appButton [variant]="variant()" routerLink="/projects">Vedi i miei progetti</a>
    <a appButton variant="secondary" href="mailto:hello@example.com">Parliamone</a>
  `,
})
class ButtonHost {
  readonly variant = signal<ButtonVariant>('primary');
}

describe('Button', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ButtonHost],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
  });

  function render() {
    const fixture = TestBed.createComponent(ButtonHost);
    fixture.detectChanges();
    const [routeLink, mailLink] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('a'),
    );
    return { fixture, routeLink, mailLink };
  }

  it('renders projected content on the anchor and keeps its href', () => {
    const { routeLink, mailLink } = render();

    expect(routeLink.textContent).toBe('Vedi i miei progetti');
    expect(routeLink.getAttribute('href')).toBe('/projects');
    expect(mailLink.textContent).toBe('Parliamone');
    expect(mailLink.getAttribute('href')).toBe('mailto:hello@example.com');
  });

  it('applies the shared button classes to every variant', () => {
    const { routeLink, mailLink } = render();

    for (const link of [routeLink, mailLink]) {
      expect(link.classList).toContain('inline-flex');
      expect(link.classList).toContain('min-h-12');
      expect(link.classList).toContain('rounded-full');
      expect(link.classList).toContain('hover:-translate-y-0.5');
    }
  });

  it('applies the primary and secondary variant classes', () => {
    const { routeLink, mailLink } = render();

    expect(Array.from(routeLink.classList)).toEqual(
      expect.arrayContaining(['bg-text', 'text-text-inverse', 'hover:bg-accent']),
    );
    expect(routeLink.classList).not.toContain('border');
    expect(Array.from(mailLink.classList)).toEqual(
      expect.arrayContaining(['border', 'border-border', 'text-text']),
    );
    expect(mailLink.classList).not.toContain('bg-text');
  });

  it('replaces the variant classes when the variant changes', () => {
    const { fixture, routeLink } = render();

    fixture.componentInstance.variant.set('secondary');
    fixture.detectChanges();

    expect(routeLink.classList).toContain('border-border');
    expect(routeLink.classList).not.toContain('bg-text');
    expect(routeLink.classList).toContain('inline-flex');
  });
});
