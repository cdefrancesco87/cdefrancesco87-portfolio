import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { OpenToWorkBadge } from './open-to-work-badge';

describe('OpenToWorkBadge', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [OpenToWorkBadge],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('shows the badge when the loaded site data marks the owner as available', async () => {
    const fixture = TestBed.createComponent(OpenToWorkBadge);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Disponibile da subito');

    httpTesting.expectOne('./site-data.json').flush({
      openToWork: true,
      contentful: {
        total: 0,
        items: [],
        includes: { entries: [], assets: [] },
      },
      lastUpdated: '2026-01-01T00:00:00.000Z',
    });

    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Disponibile da subito');
  });

  it('hides the badge when the loaded site data marks the owner as unavailable', async () => {
    const consoleError = vi.spyOn(console, 'error');
    const fixture = TestBed.createComponent(OpenToWorkBadge);
    fixture.detectChanges();

    httpTesting.expectOne('./site-data.json').flush({
      openToWork: false,
      contentful: {
        total: 0,
        items: [],
        includes: { entries: [], assets: [] },
      },
      lastUpdated: '2026-01-01T00:00:00.000Z',
    });

    await fixture.whenStable();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('hides the badge when the site data fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(OpenToWorkBadge);
    fixture.detectChanges();

    httpTesting
      .expectOne('./site-data.json')
      .flush('Not found', { status: 404, statusText: 'Not Found' });

    await fixture.whenStable();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
    expect(console.error).toHaveBeenCalled();
  });
});
