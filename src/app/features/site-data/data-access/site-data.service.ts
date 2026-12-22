import { HttpClient } from '@angular/common/http';
import { Injectable, Injector, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, shareReplay, startWith } from 'rxjs';
import { SiteDataState } from './site-data.types';
import { isSiteData } from './site-data.validation';

@Injectable({ providedIn: 'root' })
export class SiteDataService {
  private readonly http = inject(HttpClient);
  private readonly injector = inject(Injector);

  readonly state$ = this.http.get<unknown>('./site-data.json').pipe(
    map((data): SiteDataState => {
      if (!isSiteData(data)) {
        throw new Error('site-data.json has an invalid shape');
      }
      return { status: 'loaded', data };
    }),
    catchError((error: unknown) => {
      console.error('Unable to load public site data:', error);
      return of<SiteDataState>({ status: 'error' });
    }),
    startWith<SiteDataState>({ status: 'loading' }),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  readonly state = toSignal(this.state$, {
    initialValue: { status: 'loading' } as SiteDataState,
    injector: this.injector,
  });
}
