import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Projects } from './projects';

@Component({ selector: 'app-gallery-stub', template: 'Remote gallery' })
class GalleryStub {}

@Component({ imports: [Projects], template: '<app-projects />' })
class ProjectsHost {}

describe('Projects', () => {
  it('renders the routed gallery between the host heading and the federation note', async () => {
    TestBed.configureTestingModule({
      imports: [ProjectsHost],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{ path: '', component: GalleryStub }]),
      ],
    });
    const fixture = TestBed.createComponent(ProjectsHost);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();

    const section = (fixture.nativeElement as HTMLElement).querySelector('section');
    const heading = section?.querySelector('h1');
    expect(heading?.textContent?.trim()).toBe('Progetti');
    expect(section?.getAttribute('aria-labelledby')).toBe(heading?.id);
    expect(Array.from(section?.children ?? []).map((child) => child.tagName.toLowerCase())).toEqual(
      ['h1', 'router-outlet', 'app-gallery-stub', 'p'],
    );
    expect(section?.querySelector('app-gallery-stub')?.textContent).toBe('Remote gallery');
    expect(section?.querySelector('p')?.textContent).toContain(
      'caricato a runtime con Module Federation',
    );
  });
});
