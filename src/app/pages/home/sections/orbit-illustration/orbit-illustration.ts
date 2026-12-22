import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  selector: 'app-orbit-illustration',
  styleUrl: './orbit-illustration.css',
  templateUrl: './orbit-illustration.html',
})
export class OrbitIllustration {}
