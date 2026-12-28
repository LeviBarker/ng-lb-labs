import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [RouterLink, MatAnchor, MatButton, MatIcon],
  template: `
    @if (route(); as targetRoute) {
      <a
        mat-stroked-button
        [routerLink]="targetRoute"
        [attr.aria-label]="ariaLabel()"
        class="lab-back-button"
      >
        <mat-icon>arrow_back</mat-icon>
        <span>{{ label() }}</span>
      </a>
    } @else {
      <button
        mat-stroked-button
        type="button"
        (click)="clicked.emit()"
        [attr.aria-label]="ariaLabel()"
        class="lab-back-button"
      >
        <mat-icon>arrow_back</mat-icon>
        <span>{{ label() }}</span>
      </button>
    }
  `,
  styles: [`
    :host {
      display: inline-flex;
      flex-shrink: 0;
    }

    .lab-back-button {
      white-space: nowrap;
    }
  `],
})
export class BackButtonComponent {
  readonly route = input<string | null>('/');
  readonly label = input<string>('Back');
  readonly ariaLabel = input<string>('Back to home');
  readonly clicked = output<void>();
}
