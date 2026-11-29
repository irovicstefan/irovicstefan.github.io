import { Component, ElementRef, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AppHeaderComponent } from '../app-header/app-header.component';

// Layout of signed-in pages outside a portal (My events, New event, Profile): the same header
// as the portals, without the primary navigation, because no event or venue is selected yet.
@Component({
  selector: 'app-simple-shell',
  imports: [AppHeaderComponent, RouterOutlet, TranslocoDirective],
  templateUrl: './simple-shell.component.html',
  styleUrl: './simple-shell.component.scss',
})
export class SimpleShellComponent {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  // A plain href="#main-content" would resolve against <base href> and reload the start page.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
