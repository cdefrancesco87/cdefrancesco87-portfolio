import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RemoteUnavailable } from './remote-unavailable';

describe('RemoteUnavailable', () => {
  it('announces the failure and offers a retry button', () => {
    TestBed.configureTestingModule({
      imports: [RemoteUnavailable],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(RemoteUnavailable);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toBe(
      'Non è stato possibile caricare i progetti.',
    );
    const retry = element.querySelector('button');
    expect(retry?.textContent).toBe('Riprova');
    expect(retry?.getAttribute('type')).toBe('button');
  });
});
