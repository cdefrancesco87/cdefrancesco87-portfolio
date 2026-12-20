import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SiteDataService } from './site-data.service';
import { SiteDataState } from './site-data.types';
import { ContentfulContent } from './contentful-content.component';

describe('ContentfulContent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentfulContent],
      providers: [
        {
          provide: SiteDataService,
          useValue: {
            state: signal<SiteDataState>({
              status: 'loaded',
              data: {
                openToWork: true,
                lastUpdated: '2026-01-01T00:00:00.000Z',
                contentful: {
                  total: 1,
                  items: [
                    {
                      id: 'profile',
                      contentTypeId: 'profile',
                      fields: {
                        title: 'My profile',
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
                              data: {
                                target: { sys: { type: 'Link', linkType: 'Asset', id: 'image' } },
                              },
                              content: [],
                            },
                          ],
                        },
                      },
                    },
                  ],
                  includes: {
                    entries: [
                      {
                        id: 'project',
                        contentTypeId: 'project',
                        fields: { title: 'Linked project' },
                      },
                    ],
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
              },
            }),
          },
        },
      ],
    }).compileComponents();
  });

  it('renders linked entries, Rich Text, and included images', () => {
    const fixture = TestBed.createComponent(ContentfulContent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Linked project');
    expect(element.textContent).toContain('Rich text description');
    expect(element.querySelector('img')?.getAttribute('src')).toBe(
      'https://images.ctfassets.net/example/project.png',
    );
    expect(element.querySelector('img')?.getAttribute('alt')).toBe('Project preview');
  });
});
