import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Button } from '../../../shared/ui/atoms/button/button';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  selector: 'app-remote-unavailable',
  templateUrl: './remote-unavailable.html',
})
export class RemoteUnavailable {
  private readonly document = inject(DOCUMENT);

  // A failed dynamic import stays rejected for the life of the page, so only a reload asks the
  // browser for the remote entry and its chunks again.
  protected reload(): void {
    this.document.location.reload();
  }
}
