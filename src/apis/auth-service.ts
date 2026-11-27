import { ApiClientBase } from '../Services/ApiClientBase';
import { SettingsStore } from '../Core/settings-store';

interface LoginResponse {
  access?: string;
  refresh?: string;
  xsrfToken?: string;
  sessionToken?: string;
  username?: string;
  email?: string;
}

export class AuthService {
  constructor(
    private readonly api: ApiClientBase,
    private readonly settings: SettingsStore
  ) {}

  async login(username: string, password: string, remember = true): Promise<boolean> {
     
    const response = await this.api.post<LoginResponse>('loginUser', {
      'email' : username,
      'password' : password,
    });
   
    const data = response.data;
    console.log(response);
    const xsrfToken = data.xsrfToken ?? data.xsrfToken ?? '';
    const sessionToken = data.sessionToken ?? data.sessionToken ?? '';

    // if (!xsrfToken || !sessionToken) {
    //   return false;
    // }

    // this.settings.saveTokens(xsrfToken, sessionToken);
    this.settings.username = data.username ?? username;
    this.settings.rememberLogin = remember;
    this.settings.loginUser = true;
    return true;
  }

  logout(): void {
    this.settings.clearSession();
  }

  isLoggedIn(): boolean {
    return true;
  }
}
