import { Component, computed, inject, signal } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard, MatCardAvatar, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatFormField, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { VisibleRoute, visibleRoutes } from '../../visible-routes';
import { LoginStore } from '../../slices/login/login.store';

@Component({
  selector: 'app-home',
  imports: [
    MatCard,
    MatCardAvatar,
    MatCardContent,
    MatCardTitle,
    MatButton,
    MatIconButton,
    MatIcon,
    MatCardHeader,
    MatFormField,
    MatInput,
    MatLabel,
    MatPrefix,
    MatSuffix,
    MatTooltip
  ],
  templateUrl: './home.component.html',
  standalone: true,
  styleUrl: './home.component.css'
})
export class HomeComponent {
  loginStore = inject(LoginStore)
  router = inject(Router)

  visibleRoutes = visibleRoutes
  searchQuery = signal('');

  filteredRoutes = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return this.visibleRoutes;
    }
    return this.visibleRoutes.filter(
      (route) =>
        route.title.toLowerCase().includes(query) ||
        route.path.toLowerCase().includes(query)
    );
  });

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchQuery.set('');
  }

  isLocked(route: VisibleRoute): boolean {
    return Boolean(route.protected && !this.loginStore.user());
  }

  async open(path: string) {
    await this.router.navigate([path]);
  }
}
