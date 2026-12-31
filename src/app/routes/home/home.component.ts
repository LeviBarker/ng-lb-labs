import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardAvatar, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { VisibleRoute, visibleRoutes } from '../../visible-routes';
import { LoginStore } from '../../slices/login/login.store';

@Component({
  selector: 'app-home',
  imports: [MatCard, MatCardAvatar, MatCardContent, MatCardTitle, MatButton, MatIcon, MatCardHeader, MatTooltip],
  templateUrl: './home.component.html',
  standalone: true,
  styleUrl: './home.component.css'
})
export class HomeComponent {
  loginStore = inject(LoginStore)
  router = inject(Router)

  visibleRoutes = visibleRoutes

  isLocked(route: VisibleRoute): boolean {
    return Boolean(route.protected && !this.loginStore.user());
  }

  async open(path: string) {
    await this.router.navigate([path]);
  }
}
