import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SiteDataService } from '../../data-access/site-data.service';
import { SiteData, SiteDataState } from '../../data-access/site-data.types';
import { ContentfulContent } from './contentful-content';

describe('ContentfulContent', () => {
  const siteDataState = signal<SiteDataState>({ status: 'loading' });
  const siteDataState$ = new BehaviorSubject<SiteDataState>({ status: 'loading' });

  beforeEach(async () => {
    siteDataState.set({ status: 'loading' });
    siteDataState$.next({ status: 'loading' });
    await TestBed.configureTestingModule({
      imports: [ContentfulContent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: SiteDataService,
          useValue: {
            state: siteDataState,
            state$: siteDataState$.asObservable(),
          },
        },
      ],
    }).compileComponents();
  });

  it('renders linked entries, Rich Text, and included images', () => {
    const loadedState = { status: 'loaded', data: createSiteData() } as const;
    siteDataState.set(loadedState);
    siteDataState$.next(loadedState);
    const fixture = TestBed.createComponent(ContentfulContent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Linked project');
    expect(element.textContent).toContain('Rich text description');
    expect(element.querySelector('img')?.getAttribute('src')).toBe(
      'https://images.ctfassets.net/example/project.png',
    );
    expect(element.querySelector('img')?.getAttribute('alt')).toBe('Project preview');
    expect(element.textContent).not.toContain('internalName');
    expect(element.textContent).not.toContain('shortDescription');
  });

  it('updates from loading when the site data signal emits', async () => {
    const fixture = TestBed.createComponent(ContentfulContent);
    fixture.autoDetectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Caricamento contenuti');

    const loadedState = { status: 'loaded', data: createSiteData() } as const;
    siteDataState.set(loadedState);
    siteDataState$.next(loadedState);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('My profile');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'Caricamento contenuti',
    );
  });

  it('shows an alert when the site data fails to load', () => {
    siteDataState.set({ status: 'error' });
    siteDataState$.next({ status: 'error' });
    const fixture = TestBed.createComponent(ContentfulContent);
    fixture.detectChanges();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent?.trim()).toBe('Contenuti non disponibili al momento.');
    expect((fixture.nativeElement as HTMLElement).querySelector('article')).toBeNull();
  });
});

function createSiteData(): SiteData {
  return {
    openToWork: true,
    lastUpdated: '2026-01-01T00:00:00.000Z',
    contentful: {
      total: 1,
      items: [
        {
          id: 'profile',
          contentTypeId: 'profile',
          fields: {
            internalName: 'profile',
            slug: 'my-profile',
            title: 'My profile',
            publishedDate: '2026-01-02',
            shortDescription: 'A short introduction',
            project: { sys: { type: 'Link', linkType: 'Entry', id: 'project' } },
            description: {
              nodeType: 'document',
              content: [
                {
                  nodeType: 'paragraph',
                  content: [{ nodeType: 'text', value: 'Rich text description' }],
                },
                {
                  nodeType: 'embedded-asset-block',
                  data: { target: { sys: { type: 'Link', linkType: 'Asset', id: 'image' } } },
                  content: [],
                },
              ],
            },
          },
        },
      ],
      includes: {
        entries: [{ id: 'project', contentTypeId: 'project', fields: { title: 'Linked project' } }],
        assets: [
          {
            id: 'image',
            title: 'Project image',
            description: 'Project preview',
            url: '//images.ctfassets.net/example/project.png',
            contentType: 'image/png',
          },
        ],
      },
    },
  };
}
