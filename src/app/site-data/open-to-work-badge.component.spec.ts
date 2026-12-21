import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OpenToWorkBadge } from './open-to-work-badge.component';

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
});
