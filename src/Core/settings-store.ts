import Gio from "gi://Gio?version=2.0";

export interface AppSettings {
  rememberLogin: boolean;
  accessToken: string;
  refreshToken: string;
  username: string;
  deviceName: string;
  downloadDir: string;
  lastPage: string;
}

export class SettingsStore {
  private readonly settings: Gio.Settings;

  constructor() {
    this.settings = new Gio.Settings({ schema_id: "com.nearby.sendme.app" });
  }

  get loginUser(): boolean {
    return this.settings.get_boolean("login-user");
  }

  set loginUser(value: boolean) {
    this.settings.set_boolean("login-user", value);
  }

  get rememberLogin(): boolean {
    return this.settings.get_boolean("remember-login");
  }

  set rememberLogin(value: boolean) {
    this.settings.set_boolean("remember-login", value);
  }

  get accessToken(): string {
    return this.settings.get_string("access-token");
  }

  set accessToken(value: string) {
    this.settings.set_string("access-token", value);
  }

  get refreshToken(): string {
    return this.settings.get_string("refresh-token");
  }

  set refreshToken(value: string) {
    this.settings.set_string("refresh-token", value);
  }

  get username(): string {
    return this.settings.get_string("username");
  }

  set username(value: string) {
    this.settings.set_string("username", value);
  }

  get deviceName(): string {
    return this.settings.get_string("device-name");
  }

  set deviceName(value: string) {
    this.settings.set_string("device-name", value);
  }

  get downloadDir(): string {
    return this.settings.get_string("download-dir");
  }

  set downloadDir(value: string) {
    this.settings.set_string("download-dir", value);
  }

  get lastPage(): string {
    return this.settings.get_string("last-page");
  }

  set lastPage(value: string) {
    this.settings.set_string("last-page", value);
  }
  isLoginWithOutTokens(): boolean {
    return this.username != "";
  }

  isLoggedIn(): boolean {
    return this.rememberLogin && this.accessToken.trim().length > 0;
  }

  saveTokens(accessToken: string, refreshToken: string): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }

  clearSession(): void {
    this.accessToken = "";
    this.refreshToken = "";
    this.username = "";
    this.rememberLogin = false;
  }

  getAll(): AppSettings {
    return {
      rememberLogin: this.rememberLogin,
      accessToken: this.accessToken,
      refreshToken: this.refreshToken,
      username: this.username,
      deviceName: this.deviceName,
      downloadDir: this.downloadDir,
      lastPage: this.lastPage,
    };
  }

  getPairedDevice() {
    if (!this.settings.get_boolean("device-paired")) {
      return null;
    }

    return {
      id: this.settings.get_string("paired-device-id"),
      name: this.settings.get_string("paired-device-name"),
      ip: this.settings.get_string("paired-device-ip"),
      os: "Android",
      lastSeen: Date.now(),
    };
  }

  clearPair(): void {
    this.settings.set_string("paired-device-id", "");
    this.settings.set_string("paired-device-name", "");
    this.settings.set_string("paired-device-ip", "");
    this.settings.set_boolean("device-paired", false);
  }
  get pairedDevices(): string {
    return this.settings.get_string("paired-devices");
  }

  set pairedDevices(value: string) {
    this.settings.set_string("paired-devices", value);
  }
}
