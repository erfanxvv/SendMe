import Gtk from 'gi://Gtk?version=4.0';
import Adw from 'gi://Adw?version=1';
import GObject from 'gi://GObject?version=2.0';
import { AuthService } from '../apis/auth-service';

export const LoginDialog = GObject.registerClass(
class LoginDialog extends Adw.Window {
  private readonly authService: AuthService;
  private emailEntry: Gtk.Entry | null = null;
  private passwordEntry: Gtk.Entry | null = null;
  private errorLabel: Gtk.Label | null = null;
  private loginButton: Gtk.Button | null = null;
  private spinner: Gtk.Spinner | null = null;

  constructor(parent: Gtk.Window, authService: AuthService) {
    super({
      transient_for: parent,
      modal: true,
      title: 'Welcome to SendMe',
      default_width: 400,
      default_height: 480,
      resizable: false,
      deletable: false,
    });

    this.authService = authService;

    // Main container
    const mainBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 0,
      margin_top: 0,
      margin_bottom: 0,
      margin_start: 0,
      margin_end: 0,
    });

    // Header with icon
    const headerBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_top: 32,
      margin_bottom: 24,
      margin_start: 24,
      margin_end: 24,
      halign: Gtk.Align.CENTER,
    });

    // App icon
    const appIcon = new Gtk.Image({
      icon_name: "network-wireless-symbolic",
      pixel_size: 80,
    });
    appIcon.add_css_class("accent");

    const titleLabel = new Gtk.Label({
      label: "SendMe",
      css_classes: ["title-1"],
      halign: Gtk.Align.CENTER,
    });

    const subtitleLabel = new Gtk.Label({
      label: "Local File Sharing & Sync",
      css_classes: ["dim-label"],
      halign: Gtk.Align.CENTER,
    });

    headerBox.append(appIcon);
    headerBox.append(titleLabel);
    headerBox.append(subtitleLabel);

    // Warning box
    const warningBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
      margin_top: 8,
      margin_bottom: 8,
      margin_start: 24,
      margin_end: 24,
    });
    warningBox.add_css_class("warning-box");

    const warningIcon = new Gtk.Image({
      icon_name: "dialog-warning-symbolic",
      pixel_size: 20,
    });
    warningIcon.add_css_class("warning-icon");

    const warningLabel = new Gtk.Label({
      label: "Please login to use our service",
      wrap: true,
      xalign: 0,
    });
    warningLabel.add_css_class("warning-text");

    warningBox.append(warningIcon);
    warningBox.append(warningLabel);

    // Form container
    const formBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_top: 16,
      margin_bottom: 16,
      margin_start: 24,
      margin_end: 24,
    });

    // Email field
    const emailBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 4,
    });

    const emailLabel = new Gtk.Label({
      label: "Email Address",
      css_classes: ["dim-label", "caption"],
      halign: Gtk.Align.START,
    });

    this.emailEntry = new Gtk.Entry({
      placeholder_text: "Enter your email",
      css_classes: ["rounded"],
    });
    this.emailEntry.set_icon_from_icon_name(Gtk.EntryIconPosition.PRIMARY, "user-available-symbolic");
    this.emailEntry.set_icon_tooltip_text(Gtk.EntryIconPosition.PRIMARY, "Email");

    emailBox.append(emailLabel);
    emailBox.append(this.emailEntry);

    // Password field
    const passwordBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 4,
    });

    const passwordLabel = new Gtk.Label({
      label: "Password",
      css_classes: ["dim-label", "caption"],
      halign: Gtk.Align.START,
    });

    this.passwordEntry = new Gtk.Entry({
      placeholder_text: "Enter your password",
      visibility: false,
      css_classes: ["rounded"],
    });
    this.passwordEntry.set_icon_from_icon_name(Gtk.EntryIconPosition.PRIMARY, "dialog-password-symbolic");
    this.passwordEntry.set_icon_tooltip_text(Gtk.EntryIconPosition.PRIMARY, "Password");
    
    // Show/hide password toggle
    this.passwordEntry.set_icon_from_icon_name(Gtk.EntryIconPosition.SECONDARY, "eye-not-visible-symbolic");
    this.passwordEntry.set_icon_tooltip_text(Gtk.EntryIconPosition.SECONDARY, "Show password");
    this.passwordEntry.connect("icon-press", (entry: Gtk.Entry, position: Gtk.EntryIconPosition) => {
      if (position === Gtk.EntryIconPosition.SECONDARY) {
        const isVisible = entry.get_visibility();
        entry.set_visibility(!isVisible);
        entry.set_icon_from_icon_name(
          Gtk.EntryIconPosition.SECONDARY,
          isVisible ? "eye-visible-symbolic" : "eye-not-visible-symbolic"
        );
      }
    });

    passwordBox.append(passwordLabel);
    passwordBox.append(this.passwordEntry);

    // Error label
    this.errorLabel = new Gtk.Label({
      visible: false,
      wrap: true,
      xalign: 0,
      css_classes: ["error"],
      margin_top: 4,
    });

    // Buttons container
    const buttonBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
      margin_top: 8,
      halign: Gtk.Align.END,
    });

    // Cancel button
    const cancelButton = new Gtk.Button({
      label: "Cancel",
      css_classes: ["pill"],
    });
    cancelButton.connect('clicked', () => {
      this.close();
    });

    // Login button with spinner
    const loginButtonBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    this.spinner = new Gtk.Spinner({
      spinning: false,
      visible: false,
    });

    this.loginButton = new Gtk.Button({
      label: "Login",
      css_classes: ["suggested-action", "pill"],
    });
    this.loginButton.connect('clicked', () => {
      this.handleLogin();
    });

    loginButtonBox.append(this.spinner);
    loginButtonBox.append(this.loginButton);

    buttonBox.append(cancelButton);
    buttonBox.append(loginButtonBox);

    // Add everything to form
    formBox.append(emailBox);
    formBox.append(passwordBox);
    formBox.append(this.errorLabel);
    formBox.append(buttonBox);

    // Add all sections to main box
    mainBox.append(headerBox);
    mainBox.append(warningBox);
    mainBox.append(formBox);

    // Add some bottom padding
    const bottomPadding = new Gtk.Box({
      margin_bottom: 16,
    });
    mainBox.append(bottomPadding);

    this.set_content(mainBox);

    // Enter key to submit
    this.emailEntry.connect("activate", () => {
      this.passwordEntry?.grab_focus();
    });
    this.passwordEntry.connect("activate", () => {
      this.handleLogin();
    });
  }

  private async handleLogin(): Promise<void> {
    if (!this.emailEntry || !this.passwordEntry || !this.loginButton || !this.spinner || !this.errorLabel) {
      return;
    }

    const email = this.emailEntry.get_text().trim();
    const password = this.passwordEntry.get_text();

    this.errorLabel.set_visible(false);
    this.errorLabel.set_label('');

    if (!email || !password) {
      this.errorLabel.set_label('Please enter both email and password.');
      this.errorLabel.set_visible(true);
      return;
    }

    // Show spinner and disable button
    this.spinner.set_visible(true);
    this.spinner.start();
    this.loginButton.set_sensitive(false);
    this.loginButton.set_label("Logging in...");

    try {
      const success = await this.authService.login(email, password,false);
      
      if (!success) {
        this.errorLabel.set_label('Invalid email or password.');
        this.errorLabel.set_visible(true);
        this.loginButton.set_sensitive(true);
        this.loginButton.set_label("Login");
        this.spinner.stop();
        this.spinner.set_visible(false);
        return;
      }

      // Success - close dialog
      this.close();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.errorLabel.set_label(`Login failed: ${message}`);
      this.errorLabel.set_visible(true);
      this.loginButton.set_sensitive(true);
      this.loginButton.set_label("Login");
      this.spinner.stop();
      this.spinner.set_visible(false);
    }
  }
});