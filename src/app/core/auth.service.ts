import { Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { ApiService } from './api.service';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface RegisterRequest extends LoginRequest {
  firstName: string;
  lastName: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'shiftpay_token';
  private readonly userKey = 'shiftpay_user';
  readonly currentUser = signal<AuthUser | null>(this.getUser());

  constructor(private readonly api: ApiService) {}

  login(payload: LoginRequest) {
    return this.api
      .post<AuthResponse>('/auth/login', payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  register(payload: RegisterRequest) {
    return this.api
      .post<AuthResponse>('/auth/register', payload)
      .pipe(tap((response) => this.setSession(response)));
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.currentUser.set(null);
  }

  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  getUser() {
    const storedUser = localStorage.getItem(this.userKey);

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser) as AuthUser;
    } catch {
      localStorage.removeItem(this.userKey);
      return null;
    }
  }

  isAuthenticated() {
    return Boolean(this.getToken());
  }

  private setSession(response: AuthResponse) {
    localStorage.setItem(this.tokenKey, response.token);
    localStorage.setItem(this.userKey, JSON.stringify(response.user));
    this.currentUser.set(response.user);
  }
}
