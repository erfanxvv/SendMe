import Gtk from "gi://Gtk?version=4.0";
import Adw from "gi://Adw?version=1";
import { assetPath } from "../Core/paths";

export class SetupWizard {
  private window: Adw.ApplicationWindow;
  private stack: Gtk.Stack;
  private onComplete: () => void;

  constructor(parent: Adw.ApplicationWindow, onComplete: () => void) {
    this.onComplete = onComplete;

    this.window = new Adw.ApplicationWindow({
      application: parent.get_application() as Adw.Application,
      transient_for: parent,
      modal: true,
      title: "Welcome to SendMe",
      default_width: 560,
      default_height: 600,
      resizable: false,
    });

    this.stack = new Gtk.Stack({
      transition_type: Gtk.StackTransitionType.SLIDE_LEFT_RIGHT,
      vexpand: true,
    });

    this.stack.add_named(this.createWelcomePage(), "welcome");
    this.stack.add_named(this.createFirewallPage(), "firewall");
    this.stack.add_named(this.createAndroidPage(), "android");

    this.window.set_content(this.stack);
  }

  private createWelcomePage(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 18,
      halign: Gtk.Align.CENTER,
      valign: Gtk.Align.CENTER,
      margin_start: 32,
      margin_end: 32,
      margin_top: 32,
      margin_bottom: 32,
    });

    // App logo
    const icon = Gtk.Image.new_from_file(assetPath("SendmeApp.png"));
    icon.set_pixel_size(128);
    box.append(icon);
    // Title
    const title = new Gtk.Label({
      label: "Welcome to SendMe",
    });

    title.add_css_class("title-1");
    box.append(title);

    // Description
    const description = new Gtk.Label({
      label:
        "Connect your Android phone to your Linux desktop.\n\n" +
        "Transfer files, send SMS, control your phone, " +
        "browse music, and more.",
      wrap: true,
      justify: Gtk.Justification.CENTER,
    });

    box.append(description);

    // Button
    const button = new Gtk.Button({
      label: "Get Started",
      css_classes: ["suggested-action"],
      halign: Gtk.Align.CENTER,
    });

    button.connect("clicked", () => {
      this.stack.set_visible_child_name("firewall");
    });

    box.append(button);

    return box;
  }

  private createFirewallPage(): Gtk.Widget {
    const page = new Adw.StatusPage({
      title: "Network Setup",
      description:
        "SendMe needs network access to communicate " +
        "with your Android device.",
      icon_name: "network-wireless-symbolic",
    });

    const box = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_start: 24,
      margin_end: 24,
      margin_bottom: 24,
    });

    const explanation = new Gtk.Label({
      label:
        "If UFW is enabled, allow these ports:\n\n" +
        "UDP 45454 — Device discovery\n" +
        "TCP 45455 — File receiving",
      wrap: true,
      justify: Gtk.Justification.CENTER,
    });

    const commands = new Gtk.Label({
      label: "sudo ufw allow 45454/udp\n" + "sudo ufw allow 45455/tcp",
      selectable: true,
      wrap: true,
    });

    commands.add_css_class("monospace");

    const button = new Gtk.Button({
      label: "Get Android App",
      css_classes: ["suggested-action"],
    });

    button.connect("clicked", () => {
      this.stack.set_visible_child_name("android");
    });

    box.append(explanation);
    box.append(commands);
    box.append(button);

    page.set_child(box);
    return page;
  }

  private createAndroidPage(): Gtk.Widget {
    const page = new Adw.StatusPage({
      title: "Android app",
      description:
        "If you dont have android app you can get here and install on your phone ",
      icon_name: "phone-symbolic",
    });

    const box = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_start: 24,
      margin_end: 24,
      margin_bottom: 24,
    });

    const androidDownloadbutton = new Gtk.Button({
      label: "Download Android App",
    });

    const button = new Gtk.Button({
      label: "Continue to Discovery",
      css_classes: ["suggested-action"],
    });

    androidDownloadbutton.connect("clicked", () => {});

    button.connect("clicked", () => {
      this.window.close();
      this.onComplete();
    });

    box.append(androidDownloadbutton);
    box.append(button);

    page.set_child(box);
    return page;
  }

  present(): void {
    this.window.present();
  }
}
