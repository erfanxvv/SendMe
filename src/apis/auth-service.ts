import { ApiClientBase } from "../Services/ApiClientBase";
import { SettingsStore } from "../Core/settings-store";
import { AppConfig } from "../Services/AppConfig";

interface LoginResponse {
  user: {
    id: number;
    username?: string;
    email?: string;
  };

  access_token: string;
  token_type: string;
}

export class AuthService {
  constructor(
    private readonly api: ApiClientBase,
    private readonly settings: SettingsStore,
  ) {}

  async login(
    username: string,
    password: string,
    remember = true,
  ): Promise<boolean> {
    try {
      const response = await this.api.post<LoginResponse>("loginUserapp", {
        email: username,
        password,
        appKey: AppConfig.AppKey,
        appName: AppConfig.AppName,
      });

      const data = response.data;

      if (!data?.access_token) {
        return false;
      }

      this.settings.accessToken = data.access_token;
      this.settings.username = data.user.username ?? username;
      this.settings.rememberLogin = remember;
      this.settings.loginUser = true;

      return true;
    } catch (error) {
      console.error("Login failed:", error);
      return false;
    }
  }

  logout(): void {
    this.settings.clearSession();
  }

  isLoggedIn(): boolean {
    return this.settings.loginUser;
  }
}
