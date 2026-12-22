import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SectionKicker } from './section-kicker';

@Component({
  imports: [SectionKicker],
  template: '<app-section-kicker>01 / CHI SONO</app-section-kicker>',
})
class SectionKickerHost {}

describe('SectionKicker', () => {
  it('renders projected content with the kicker typography', () => {
    TestBed.configureTestingModule({
      imports: [SectionKickerHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(SectionKickerHost);
    fixture.detectChanges();

    const kicker = (fixture.nativeElement as HTMLElement).querySelector('app-section-kicker');
    expect(kicker?.textContent).toBe('01 / CHI SONO');
    expect(Array.from(kicker?.classList ?? [])).toEqual([
      'block',
      'text-kicker',
      'font-bold',
      'tracking-[0.13em]',
      'text-text-muted',
    ]);
  });
});
