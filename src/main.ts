import Gtk from "gi://Gtk?version=4.0";
import Adw from "gi://Adw?version=1";
import Gio from "gi://Gio?version=2.0";
import GLib from "gi://GLib?version=2.0";
import Gdk from "gi://Gdk?version=4.0";
import { PhonePage } from "./Pages/phone-page";
import { SendPage } from "./Pages/send-page";
import { SmsPage } from "./Pages/sms-page";
import { ReceivePage } from "./Pages/receive-page";
import { MusicPage } from "./Pages/music-page";
import { SettingsPage } from "./Pages/settings-page";
import { CameraPage } from "./Pages/camera-page";
import { AuthService } from "./apis/auth-service";
import { SettingsStore } from "./Core/settings-store";
import { ApiClientBase } from "./Services/ApiClientBase";
import { LoginDialog } from "./Pages/login";
import { AppUrls } from "./Core/urls";
import { DiscoveryService } from "./Core/discoveryService";
import { PairedDevice, PairManager } from "./Core/PairManager";
import { TcpClient } from "./Core/TcpClient";
import { SetupWizard } from "./Pages/setupWizard";
import { TrayIcon } from "./Core/TrayIcon";
import { assetPath } from "./Core/paths";
import Notify from "gi://Notify";
import { AppService } from "./apis/app_service";
Adw.init();

class SendMeApp {
  private app: Adw.Application;
  private readonly settingsStore: SettingsStore;
  private readonly apiClient: ApiClientBase;
  private readonly authService: AuthService;
  private readonly appService: AppService;
  private mainWindow: Adw.ApplicationWindow | null = null;
  private musicPage: MusicPage | null = null;
  private discoveryService: DiscoveryService;
  private pairManager: PairManager;
  private sendPage: SendPage | null = null;
  private isLoginShown: boolean = false;
  private currentContent: Gtk.Widget | null = null;
  private isPair = false;
  private isShowingMainUI = false;
  private discoveryCallback: ((device: PairedDevice) => void) | null = null;
  private tcpClient: TcpClient | null = null;
  private tray: TrayIcon | null = null;
  private initializedPages = new Set<string>();
  private pageContainers = new Map<string, Gtk.Box>();
  private viewStack: Adw.ViewStack | null = null;

  constructor() {
    // Initialize PairManager and DiscoveryService
    this.settingsStore = new SettingsStore();

    this.pairManager = new PairManager(this.settingsStore);

    this.discoveryService = new DiscoveryService(this.pairManager);

    this.app = new Adw.Application({
      application_id: "com.nearby.sendme.app",
      flags: Gio.ApplicationFlags.FLAGS_NONE,
    });

    this.apiClient = new ApiClientBase(AppUrls.apiBaseUrl, {
      useBearerAuth: true,

      getAccessToken: () => this.settingsStore.accessToken,

      setTokens: (accessToken, refreshToken) => {
        this.settingsStore.accessToken = accessToken;
      },

      clearTokens: () => {
        this.settingsStore.accessToken = "";
      },

      onUnauthorized: () => {
        this.showLogin();
      },
    });

    this.authService = new AuthService(this.apiClient, this.settingsStore);
    this.appService = new AppService(this.apiClient, this.settingsStore);

    // Load CSS after app is created but before activation
    this.loadCss();

    this.app.connect("activate", () => this.onActivate());
  }

  private async GetProService() {
    try {
      const data = await this.appService.GetAppServices();

      if (data && Array.isArray(data)) {
        console.log("is array");
        this.ShowServicesDialog(data, this.mainWindow!);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("GetProService error:", message);
    }
  }

  private ShowServicesDialog(data: any[], parent: Gtk.Window) {
    const dialog = new Gtk.Dialog({
      title: "Available Services",
      transient_for: parent,
      modal: true,
    });

    dialog.set_default_size(500, 450);

    dialog.add_button("Close", Gtk.ResponseType.CLOSE);

    const content = dialog.get_content_area();

    const listBox = new Gtk.ListBox({
      selection_mode: Gtk.SelectionMode.NONE,
    });

    const scroll = new Gtk.ScrolledWindow({
      vexpand: true,
      hexpand: true,
      min_content_height: 300,
    });

    scroll.set_child(listBox);
    content.append(scroll);

    data.forEach((service) => {
      const row = new Gtk.ListBoxRow();

      const box = new Gtk.Box({
        orientation: Gtk.Orientation.VERTICAL,
        spacing: 6,
        margin_top: 12,
        margin_bottom: 12,
        margin_start: 12,
        margin_end: 12,
      });

      const name = new Gtk.Label({
        label: service.name,
        xalign: 0,
        wrap: true,
      });

      name.add_css_class("heading");

      const description = new Gtk.Label({
        label: service.description || "No description available",
        xalign: 0,
        wrap: true,
      });

      description.add_css_class("dim-label");

      const details = new Gtk.Label({
        label: `Activation Code: ${service.serviceActivatedCode}`,
        xalign: 0,
      });

      const status = new Gtk.Label({
        label: service.isActive ? "Active" : "Inactive",
        xalign: 0,
      });

      status.add_css_class(service.isActive ? "success" : "error");

      box.append(name);
      box.append(description);
      box.append(details);
      box.append(status);

      row.set_child(box);
      listBox.append(row);
    });

    dialog.connect("response", () => {
      dialog.close();
    });

    dialog.present();
  }

  private setupTray(): void {
    this.tray = new TrayIcon({
      iconPath: assetPath("SendmeApp.png"),
      title: "SendMe",
      onOpen: () => this.showWindow(),
      onRefresh: () => this.refresh(),
      onExit: () => this.exitApp(),
    });
    this.tray.start();

    // Keep the app alive when the window is closed/hidden.
    this.app.hold();
    this.mainWindow?.set_hide_on_close(true);
  }

  private showWindow(): void {
    if (!this.mainWindow) return;
    this.mainWindow.unminimize();
    this.mainWindow.present();
  }

  private refresh(): void {
    // TODO: implement your refresh logic here
    print("Tray: refresh requested");
  }

  private exitApp(): void {
    this.tray?.stop();
    this.cleanup();
    this.app.release();
    this.app.quit();
  }

  private loadCss(): void {
    try {
      const cssProvider = new Gtk.CssProvider();

      // Try to load CSS file
      const cssFile = Gio.File.new_for_path("style.css");

      // Check if file exists
      if (cssFile.query_exists(null)) {
        const [success, cssData] = cssFile.load_contents(null);
        if (success) {
          // Convert Uint8Array to string
          cssProvider.load_from_data(new TextDecoder().decode(cssData), 1);

          // Get the default display
          const display = Gdk.Display.get_default();
          if (display) {
            Gtk.StyleContext.add_provider_for_display(
              display,
              cssProvider,
              Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION,
            );
            print("CSS loaded successfully");
          }
        }
      } else {
        print("style.css not found, using default styles");
        // Load default CSS from string
        const defaultCss = `
        .warning-box {
          background: alpha(#ffd700, 0.08);
          border: 1px solid alpha(#ffd700, 0.2);
          border-radius: 8px;
          padding: 8px 12px;
          margin: 8px 24px;
        }
        .warning-icon { color: #ffd700; }
        .warning-text { 
          color: #ffd700;
          font-weight: 500;
        }
        .rounded { border-radius: 8px; }
        .pill { 
          border-radius: 20px;
          padding: 4px 16px;
        }
        .accent { color: @accent_color; }
        .dim-label { opacity: 0.7; }
        .caption { font-size: 0.9em; }
        .error { color: @error_color; }
        .title-1 { 
          font-size: 2.0em;
          font-weight: 600;
        }
        .card {
          background: alpha(currentColor, 0.03);
          border-radius: 8px;
          padding: 8px 12px;
        }
        entry:focus {
          border-color: @accent_color;
          box-shadow: 0 0 0 2px alpha(@accent_color, 0.3);
        }
      `;
        cssProvider.load_from_data(defaultCss);

        const display = Gdk.Display.get_default();
        if (display) {
          Gtk.StyleContext.add_provider_for_display(
            display,
            cssProvider,
            Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION,
          );
          print("Default CSS loaded");
        }
      }
    } catch (e) {
      print("Could not load CSS:", e);
    }
  }

  private showLogin(parentWindow: Gtk.Window | null = null): void {
    if (this.isLoginShown) return;
    // this.isLoginShown = true;

    const target = parentWindow || this.mainWindow;
    if (!target) {
      print("No target window for login");
      return;
    }

    const dialog = new LoginDialog(target, this.authService);

    // Connect to response signal if available
    dialog.connect("close-request", () => {
      this.isLoginShown = false;
      if (this.authService.isLoggedIn()) {
        print("Login successful, proceeding...");
        // Small delay to ensure dialog is closed
        GLib.timeout_add(GLib.PRIORITY_DEFAULT, 100, () => {
          this.startDiscovery();
          return false;
        });
      } else {
        print("Login cancelled/failed");
        // Show login again if not logged in
        GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
          this.showLogin(this.mainWindow);
          return false;
        });
      }
      return false;
    });

    dialog.present();
  }

  private startDiscovery(): void {
    print("Starting discovery...");

    this.isPair = false;
    this.isShowingMainUI = false;

    this.showWaitingForDevice();
    this.discoveryService.start();
  }

  private showWaitingForDevice(): void {
    if (!this.mainWindow) {
      return;
    }

    // Clear existing content - use set_content(null)
    this.mainWindow.set_content(null);

    // Create main container
    const mainBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 24,
      margin_top: 48,
      margin_bottom: 48,
      margin_start: 24,
      margin_end: 24,
    });

    // Status page
    const statusPage = new Adw.StatusPage({
      title: "Waiting for device...",
      description:
        "Make sure your Android device has the SendMe app open and is on the same network.",
      icon_name: "network-wireless-symbolic",
    });

    // Spinner
    const spinner = new Gtk.Spinner({
      spinning: true,
      halign: Gtk.Align.CENTER,
      margin_top: 24,
    });

    // Buttons box
    const buttonBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
      halign: Gtk.Align.CENTER,
      margin_top: 16,
    });

    // Retry button
    const retryButton = new Gtk.Button({
      label: "Retry Discovery",
      css_classes: ["pill"],
    });
    retryButton.connect("clicked", () => {
      this.discoveryService.start();
      print("Discovery retried");
    });

    // Manual entry button
    const manualButton = new Gtk.Button({
      label: "Manual Entry",
      css_classes: ["pill"],
    });
    manualButton.connect("clicked", () => {
      this.showManualEntryDialog();
    });

    buttonBox.append(retryButton);
    buttonBox.append(manualButton);

    const devicesBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_top: 24,
      hexpand: true,
    });

    const devicesTitle = new Gtk.Label({
      label: "Previously Paired Devices",
      xalign: 0,
      css_classes: ["title-3"],
    });

    devicesBox.append(devicesTitle);

    const devices = this.pairManager.getDevices();

    if (devices.length === 0) {
      devicesBox.append(
        new Gtk.Label({
          label: "No paired devices yet.",
          css_classes: ["dim-label"],
        }),
      );
    }

    for (const device of devices) {
      const row = new Adw.ActionRow({
        title: device.name,
        subtitle: `${device.os} • ${device.ip}`,
      });

      row.add_prefix(
        new Gtk.Image({
          icon_name: "phone-symbolic",
          pixel_size: 24,
        }),
      );

      const connectButton = new Gtk.Button({
        label: "Connect",
        valign: Gtk.Align.CENTER,
        css_classes: ["suggested-action", "pill"],
      });

      connectButton.connect("clicked", () => {
        this.connectToDevice(device);
      });

      row.add_suffix(connectButton);

      devicesBox.append(row);
    }

    // Add everything to main box
    mainBox.append(statusPage);
    mainBox.append(spinner);
    mainBox.append(buttonBox);
    mainBox.append(devicesBox);

    // Set content
    this.currentContent = mainBox;
    this.mainWindow.set_content(mainBox);
    this.mainWindow.present();

    // Remove previous callback if one exists
    if (this.discoveryCallback) {
      this.discoveryService.removeDiscoveryCallback(this.discoveryCallback);

      this.discoveryCallback = null;
    }

    this.discoveryCallback = (device: PairedDevice) => {
      // Ignore duplicate discovery packets
      if (this.isPair || this.isShowingMainUI) {
        print("Ignoring duplicate device discovery");
        return;
      }

      print(`Device found: ${device.name} ${device.ip}`);

      const isKnownDevice = this.pairManager.isPaired(device.id);

      if (isKnownDevice) {
        // Update saved device information
        this.pairManager.updateDevice(device);

        // Known device: connect automatically
        this.connectToDiscoveredDevice(device);
        return;
      }

      // New device: ask for approval
      const dialog = new Adw.AlertDialog({
        heading: "New device found",
        body: `Allow "${device.name}" (${device.ip}) to pair with SendMe?`,
      });

      dialog.add_response("reject", "Reject");
      dialog.add_response("approve", "Approve");
      dialog.set_response_appearance(
        "approve",
        Adw.ResponseAppearance.SUGGESTED,
      );

      dialog.set_default_response("approve");
      dialog.set_close_response("reject");

      dialog.choose(this.mainWindow, null, (source, result) => {
        const response = dialog.choose_finish(result);

        if (response !== "approve") {
          print(`Pairing rejected: ${device.name}`);
          return;
        }

        // Save only after user approval
        this.pairManager.addDevice(device);

        print(`Device approved and paired: ${device.name}`);

        this.connectToDiscoveredDevice(device);
      });
    };

    this.discoveryService.addDiscoveryCallback(this.discoveryCallback);
  }

  private connectToDiscoveredDevice(device: PairedDevice): void {
    this.isPair = true;

    this.pairManager.setActiveDevice(device);
    this.startTcpClient(device);

    if (this.discoveryCallback) {
      this.discoveryService.removeDiscoveryCallback(this.discoveryCallback);
      this.discoveryCallback = null;
    }

    GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
      if (!this.isShowingMainUI) {
        this.showMainUI();
      }

      return GLib.SOURCE_REMOVE;
    });
  }

  private connectToDevice(device: PairedDevice): void {
    print(`Connecting to ${device.name} (${device.ip})`);

    this.pairManager.setActiveDevice(device);

    this.isPair = true;
    this.startTcpClient(device);
    this.showMainUI();
  }

  private showManualEntryDialog(): void {
    if (!this.mainWindow) return;

    const dialog = new Gtk.Dialog({
      title: "Manual Device Entry",
      modal: true,
      resizable: false,
      default_width: 400,
      transient_for: this.mainWindow,
    });

    const content = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_top: 16,
      margin_bottom: 16,
      margin_start: 16,
      margin_end: 16,
    });

    const ipEntry = new Adw.EntryRow({
      title: "Device IP Address",
      text: "Enter IP address (e.g., 192.168.1.100)",
    });

    const nameEntry = new Adw.EntryRow({
      title: "Device Name (Optional)",
      text: "Enter a friendly name",
    });

    content.append(ipEntry);
    content.append(nameEntry);

    const buttonBox = new Gtk.Box({
      halign: Gtk.Align.END,
      spacing: 8,
      margin_top: 12,
    });

    const cancelBtn = new Gtk.Button({
      label: "Cancel",
      css_classes: ["pill"],
    });
    cancelBtn.connect("clicked", () => dialog.close());

    const saveBtn = new Gtk.Button({
      label: "Connect",
      css_classes: ["suggested-action", "pill"],
    });
    saveBtn.connect("clicked", () => {
      const ip = ipEntry.get_text();
      if (!ip) {
        print("No IP entered");
        return;
      }

      const device = {
        id: "manual",
        name: nameEntry.get_text() || "Android Device",
        ip: ip,
        os: "Android",
        lastSeen: Date.now(),
      };

      this.pairManager.addDevice(device);
      this.pairManager.setActiveDevice(device);
      dialog.close();

      this.isPair = true;

      if (!this.isShowingMainUI) {
        this.showMainUI();
      }
    });

    buttonBox.append(cancelBtn);
    buttonBox.append(saveBtn);
    content.append(buttonBox);

    dialog.get_content_area().append(content);
    dialog.show();
  }

  private showMainUI(): void {
    if (!this.mainWindow) {
      print("Main window is null, cannot show UI");
      return;
    }

    if (this.isShowingMainUI) {
      print("Main UI already showing, ignoring request");
      return;
    }

    this.isShowingMainUI = true;

    print("Showing main UI...");

    // Clear existing content - use set_content(null)
    this.mainWindow.set_content(null);

    const device = this.pairManager.getDevice();
    const deviceName = device?.name || "Unknown";
    const deviceIp = device?.ip || "";

    const rootBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
    });

    const headerBar = new Adw.HeaderBar();

    const titleWidget = new Adw.WindowTitle({
      title: `SendMe - ${deviceName}`,
      subtitle: `Connected to ${deviceIp}`,
    });

    headerBar.set_title_widget(titleWidget);

    // Login button
    const loginButton = new Gtk.Button({
      icon_name: this.settingsStore.loginUser
        ? "avatar-default-symbolic"
        : "system-users-symbolic",
      tooltip_text: this.settingsStore.loginUser ? "Account" : "Login",
      valign: Gtk.Align.CENTER,
    });

    loginButton.connect("clicked", () => {
      if (!this.settingsStore.loginUser) {
        this.showLogin();
      } else {
        this.showAccountDialog();
      }
    });

    const proServiceButton = new Gtk.Button({
      icon_name: "graphics-symbolic",
      tooltip_text: "Pro Service",
      valign: Gtk.Align.CENTER,
    });

    loginButton.add_css_class("flat");
    proServiceButton.add_css_class("flat");

    proServiceButton.connect("clicked", () => {
      this.GetProService();
    });

    const aboutButton = new Gtk.Button({
      icon_name: "help-about-symbolic",
      tooltip_text: "About SendMe",
      valign: Gtk.Align.CENTER,
    });

    aboutButton.connect("clicked", () => {
      const aboutWindow = new Adw.AboutWindow({
        transient_for: this.mainWindow, // Your main window
        modal: true,
        application_name: "SendMe",
        application_icon: "com.nearby.sendme.app",
        developer_name: "Nearby",
        version: "1.0.1-beta",
        comments:
          "A simple and fast file-sharing application for Linux and Android.",
        website: "https://github.com/erfanxvv/SendMe",
        developers: ["Nearby"],
        copyright: "© 2026 SendMe",
      });

      aboutWindow.add_link(
        "GitHub Repository",
        "https://github.com/erfanxvv/SendMe",
      );

      aboutWindow.present();
    });

    headerBar.pack_end(loginButton);
    headerBar.pack_end(proServiceButton);
    headerBar.pack_end(aboutButton);

    // Device status indicator
    const statusBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 6,
    });

    const statusIcon = new Gtk.Image({
      icon_name: "network-wireless-symbolic",
      pixel_size: 16,
    });

    const statusLabel = new Gtk.Label({
      label: "● Online",
    });

    statusLabel.add_css_class("accent");

    statusBox.append(statusIcon);
    statusBox.append(statusLabel);

    headerBar.pack_end(statusBox);

    const viewStack = new Adw.ViewStack({
      vexpand: true,
      hexpand: true,
    });

    this.viewStack = viewStack;

    // Register pages without creating their actual UI.

    this.addLazyPage(viewStack, "send", "Send", "document-send-symbolic");

    this.addLazyPage(
      viewStack,
      "receive",
      "Receive",
      "network-wireless-symbolic",
    );

    this.addLazyPage(viewStack, "sms", "SMS", "chat-message-new-symbolic");

    this.addLazyPage(viewStack, "phone", "Phone", "call-start-symbolic");

    this.addLazyPage(viewStack, "music", "Music", "music-artist-symbolic");

    this.addLazyPage(viewStack, "camera", "Camera", "camera-photo-symbolic");

    this.addLazyPage(
      viewStack,
      "settings",
      "Settings",
      "preferences-system-symbolic",
    );

    // Initialize pages only when selected.
    viewStack.connect("notify::visible-child-name", () => {
      const pageName = viewStack.get_visible_child_name();

      if (!pageName) return;

      print(`[UI] Active page: ${pageName}`);

      this.initializePage(pageName);
    });

    // Start with Send page.
    viewStack.set_visible_child_name("send");

    // Initialize initial page.
    this.initializePage("send");
    viewStack.connect("notify::visible-child-name", () => {
      const pageName = viewStack.get_visible_child_name();

      print(`[UI] Active page: ${pageName}`);

      if (pageName === "music") {
        print("[Music] Loading music library...");
      }
    });

    const switcher = new Adw.ViewSwitcherBar({
      stack: viewStack,
      reveal: true,
    });

    rootBox.append(headerBar);
    rootBox.append(viewStack);
    rootBox.append(switcher);

    this.currentContent = rootBox;
    this.mainWindow.set_content(rootBox);
    this.mainWindow.present();
    print("Main UI presented");
  }

  private initializePage(pageName: string): void {
    if (this.initializedPages.has(pageName)) {
      return;
    }

    const container = this.pageContainers.get(pageName);

    if (!container || !this.tcpClient) {
      return;
    }

    print(`[UI] Initializing ${pageName} page...`);

    let widget: Gtk.Widget | null = null;

    switch (pageName) {
      case "send": {
        this.sendPage = new SendPage(
          this.discoveryService,
          this.pairManager,
          this.tcpClient,
        );

        widget = this.sendPage.createSendPage();
        break;
      }

      case "receive": {
        widget = new ReceivePage(this.tcpClient).createReceivePage();
        break;
      }

      case "sms": {
        widget = new SmsPage(this.pairManager, this.tcpClient).createSmsPage();
        break;
      }

      case "phone": {
        widget = new PhonePage(
          this.mainWindow!,
          this.tcpClient,
        ).createPhonePage();
        break;
      }

      case "music": {
        this.musicPage = new MusicPage(this.tcpClient);
        widget = this.musicPage.createMusicPage();
        break;
      }

      case "camera": {
        const cameraPage = new CameraPage(this.tcpClient);
        widget = cameraPage.createCameraPage();
        break;
      }

      case "settings": {
        widget = new SettingsPage().createSettingsPage(this.mainWindow!);
        break;
      }
    }

    if (!widget) {
      return;
    }

    // Insert actual page into its existing container.
    container.append(widget);

    this.initializedPages.add(pageName);

    print(`[UI] ${pageName} page initialized`);
  }

  private addLazyPage(
    stack: Adw.ViewStack,
    name: string,
    title: string,
    icon: string,
  ): void {
    // Empty container; actual page will be created later.
    const container = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      hexpand: true,
      vexpand: true,
    });

    stack.add_titled(container, name, title);

    const page = stack.get_page(container);

    if (page) {
      page.set_icon_name(icon);
    }

    this.pageContainers.set(name, container);
  }

  private onActivate() {
    this.mainWindow = new Adw.ApplicationWindow({
      application: this.app,
      title: "SendMe",
      default_width: 1280,
      default_height: 720,
    });

    const settings = new Gio.Settings({
      schema_id: "com.nearby.sendme.app",
    });

    if (!settings.get_boolean("setup-completed")) {
      const wizard = new SetupWizard(this.mainWindow, () => {
        settings.set_boolean("setup-completed", true);
        this.startDiscovery();
      });

      wizard.present();
    } else {
      this.startDiscovery();
      this.mainWindow.present();
    }
    this.setupTray();
  }

  private showAccountDialog(): void {
    const user = this.settingsStore.username;

    if (!user) return;

    const dialog = new Adw.MessageDialog({
      heading: "Your Account",
      body: "Welcome to SendMe!",
      transient_for: this.mainWindow,
    });

    // User information
    const content = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
    });

    content.set_margin_top(12);
    content.set_margin_bottom(12);

    const avatar = new Gtk.Image({
      icon_name: "avatar-default-symbolic",
      pixel_size: 64,
      halign: Gtk.Align.CENTER,
    });

    content.append(avatar);

    const username = new Gtk.Label({
      label: user ?? "SendMe User",
      halign: Gtk.Align.CENTER,
    });

    username.add_css_class("title-2");
    content.append(username);

    // Coffee section
    const separator = new Gtk.Separator({
      orientation: Gtk.Orientation.HORIZONTAL,
    });

    content.append(separator);

    const coffeeTitle = new Gtk.Label({
      label: "☕ Support SendMe",
      halign: Gtk.Align.CENTER,
    });

    coffeeTitle.add_css_class("title-3");
    content.append(coffeeTitle);

    const coffeeDescription = new Gtk.Label({
      label: "Enjoying SendMe? Support its development by buying me a coffee!",
      wrap: true,
      justify: Gtk.Justification.CENTER,
      halign: Gtk.Align.CENTER,
    });

    coffeeDescription.add_css_class("dim-label");
    content.append(coffeeDescription);

    // Donation buttons
    const donationBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
      homogeneous: true,
    });

    donationBox.set_halign(Gtk.Align.CENTER);

    const coffee5 = new Gtk.Button({
      label: "☕ $5",
      hexpand: true,
    });

    coffee5.add_css_class("suggested-action");

    coffee5.connect("clicked", () => {
      // TODO: Implement $5 donation
    });

    const coffee10 = new Gtk.Button({
      label: "☕ $10",
      hexpand: true,
    });

    coffee10.connect("clicked", () => {
      // TODO: Implement $10 donation
    });

    donationBox.append(coffee5);
    donationBox.append(coffee10);

    content.append(donationBox);

    dialog.set_extra_child(content);

    dialog.add_response("close", "Close");
    dialog.set_default_response("close");
    dialog.set_close_response("close");

    dialog.present();
  }

  private cleanup(): void {
    this.sendPage?.cleanup();
    this.discoveryService?.stop();
    this.musicPage?.cleanup();
  }

  public run(argv: string[]) {
    return this.app.run(argv);
  }

  private startTcpClient(device: PairedDevice): void {
    // Don't create it twice
    if (this.tcpClient) {
      print("TCP client already running");
      return;
    }

    print(`Starting TCP client for ${device.ip}`);

    console.log("main client");
    this.tcpClient = new TcpClient(device);

    // Start receiving immediately
    this.tcpClient.startFileServer();
    this.SetupEventAndroid();

    print("TCP file server started");
  }

  private SetupEventAndroid(): void {
    Notify.init("SendMe");

    this.tcpClient!.onDeviceEvent((event) => {
      console.log("PHONE EVENT:", event.event, event.data);

      if (event.event === "Test_Test") {
        const notification = Notify.Notification.new(
          "Incoming test event",
          "test",
          null,
        );
        notification.show();
      }

      if (event.event === "INCOMING_CALL") {
        const name = String(event.data.name ?? "Unknown caller");
        const number = String(event.data.number ?? "");

        const notification = Notify.Notification.new(
          "Incoming call",
          `${name}\n${number}`,
          null,
        );

        notification.show();

        console.log("Incoming call:", name, number);
      }
    });
  }
}

const app = new SendMeApp();
app.run([]);
