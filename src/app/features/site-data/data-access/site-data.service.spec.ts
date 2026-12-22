import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SiteDataService } from './site-data.service';

describe('SiteDataService', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads and validates the public site data', () => {
    const service = TestBed.inject(SiteDataService);
    expect(service.state()).toEqual({ status: 'loading' });

    httpTesting.expectOne('./site-data.json').flush({
      openToWork: true,
      contentful: {
        total: 1,
        items: [{ id: 'entry-1', contentTypeId: 'profile', fields: { title: 'Profile' } }],
        includes: { entries: [], assets: [] },
      },
      lastUpdated: '2026-01-01T00:00:00.000Z',
    });

    const state = service.state();
    expect(state.status).toBe('loaded');
    if (state.status === 'loaded') {
      expect(state.data.openToWork).toBe(true);
      expect(state.data.contentful.items[0].id).toBe('entry-1');
    }
  });

  it('exposes an error state when the response shape is invalid', () => {
    const errorSpy = vi.spyOn(console, 'error');
    const service = TestBed.inject(SiteDataService);

    httpTesting.expectOne('./site-data.json').flush({ openToWork: 'yes' });

    expect(service.state()).toEqual({ status: 'error' });
    expect(errorSpy).toHaveBeenCalled();
  });
});
