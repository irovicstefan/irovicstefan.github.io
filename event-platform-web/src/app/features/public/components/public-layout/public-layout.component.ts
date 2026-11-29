import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

// Layout of the public product site (/, /privacy, /terms): product header with sign-in and
// "Create an event", content, and a footer with the legal pages.
@Component({
  selector: 'app-public-layout',
  imports: [MatButtonModule, MatIconModule, RouterLink, RouterOutlet, TranslocoDirective],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.scss',
})
export class PublicLayoutComponent {}
