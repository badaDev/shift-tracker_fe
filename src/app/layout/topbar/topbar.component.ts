import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss',
})
export class TopbarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly currentUser = this.authService.currentUser;

  get displayName() {
    const user = this.currentUser();

    if (!user) {
      return 'Your account';
    }

    return `${user.firstName} ${user.lastName}`;
  }

  logout() {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
