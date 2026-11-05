import Adw from "@girs/adw-1";
import Gtk from "gi://Gtk?version=4.0";
import GLib from "gi://GLib?version=2.0";
import Gio from "gi://Gio?version=2.0";
import GObject from "gi://GObject?version=2.0";

class CallDialogImpl extends Adw.Window {
  private statusLabel!: Gtk.Label;
  private numberLabel!: Gtk.Label;
  private timerLabel!: Gtk.Label;
  private endButton!: Gtk.Button;
  private answerButton!: Gtk.Button;

  private dialingTimeoutId: number | null = null;
  private timerIntervalId: number | null = null;
  private connectedAt: number | null = null;
  private ringProcess: Gio.Subprocess | null = null;
  private ringLoopTimeoutId: number | null = null;


  constructor(parent: Gtk.Window, phoneNumber: string) {
    super({
      transient_for: parent,
      modal: true,
      title: "Call",
      default_width: 360,
      default_height: 260,
      resizable: false,
    });

    const toolbarView = new Adw.ToolbarView();
    const headerBar = new Adw.HeaderBar();
    toolbarView.add_top_bar(headerBar);

    const content = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 16,
      margin_top: 24,
      margin_bottom: 24,
      margin_start: 24,
      margin_end: 24,
      valign: Gtk.Align.CENTER,
      halign: Gtk.Align.FILL,
    });

    const avatar = new Gtk.Image({
      icon_name: "avatar-default-symbolic",
      pixel_size: 72,
      halign: Gtk.Align.CENTER,
    });

    this.numberLabel = new Gtk.Label({
      label: phoneNumber,
      halign: Gtk.Align.CENTER,
    });
    this.numberLabel.add_css_class("title-2");

    this.statusLabel = new Gtk.Label({
      label: "Dialing...",
      halign: Gtk.Align.CENTER,
    });
    this.statusLabel.add_css_class("dim-label");

    this.timerLabel = new Gtk.Label({
      label: "00:00",
      halign: Gtk.Align.CENTER,
      visible: false,
    });
    this.timerLabel.add_css_class("title-3");

    const actions = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
      halign: Gtk.Align.CENTER,
      margin_top: 12,
    });

    this.answerButton = new Gtk.Button({
      icon_name: "call-start-symbolic",
      css_classes: ["suggested-action", "circular"],
      tooltip_text: "Connect",
    });

    this.endButton = new Gtk.Button({
      icon_name: "call-stop-symbolic",
      css_classes: ["destructive-action", "circular"],
      tooltip_text: "End call",
    });

    this.answerButton.connect("clicked", () => {
      this.connectCall();
    });

    this.endButton.connect("clicked", () => {
      this.close();
    });

    actions.append(this.answerButton);
    actions.append(this.endButton);

    content.append(avatar);
    content.append(this.numberLabel);
    content.append(this.statusLabel);
    content.append(this.timerLabel);
    content.append(actions);

    toolbarView.set_content(content);
    this.set_content(toolbarView);

    this.connect("close-request", () => {
      this.cleanup();
      return false;
    });

    this.startDialing();
  }

  private startDialing(): void {
    this.statusLabel.set_label("Dialing...");
    this.timerLabel.set_visible(false);
    this.answerButton.set_visible(true);

    this.playDialingSound();

    this.dialingTimeoutId = GLib.timeout_add_seconds(
      GLib.PRIORITY_DEFAULT,
      15,
      () => {
        this.connectCall();
        this.dialingTimeoutId = null;
        return GLib.SOURCE_REMOVE;
      }
    );
  }

  private connectCall(): void {
    if (this.dialingTimeoutId !== null) {
      GLib.source_remove(this.dialingTimeoutId);
      this.dialingTimeoutId = null;
    }

    this.stopDialingSound();

    this.statusLabel.set_label("Connected");
    this.timerLabel.set_visible(true);
    this.answerButton.set_visible(false);

    this.connectedAt = Math.floor(Date.now() / 1000);
    this.updateTimer();

    this.timerIntervalId = GLib.timeout_add_seconds(
      GLib.PRIORITY_DEFAULT,
      1,
      () => {
        this.updateTimer();
        return GLib.SOURCE_CONTINUE;
      }
    );
  }

  private updateTimer(): void {
    if (this.connectedAt === null) {
      this.timerLabel.set_label("00:00");
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    const elapsed = now - this.connectedAt;

    const minutes = Math.floor(elapsed / 60).toString().padStart(2, "0");
    const seconds = (elapsed % 60).toString().padStart(2, "0");

    this.timerLabel.set_label(`${minutes}:${seconds}`);
  }

 private playDialingSound(): void {
  this.playOneDialingSound();

  this.ringLoopTimeoutId = GLib.timeout_add_seconds(
    GLib.PRIORITY_DEFAULT,
    3,
    () => {
      this.playOneDialingSound();
      return GLib.SOURCE_CONTINUE;
    }
  );
}


  private playOneDialingSound(): void {
  const commands: string[][] = [
    ["canberra-gtk-play", "-i", "phone-incoming-call"],
    ["paplay", "/usr/share/sounds/freedesktop/stereo/phone-incoming-call.oga"],
    ["aplay", "/usr/share/sounds/alsa/Front_Center.wav"],
  ];

  for (const command of commands) {
    try {
      this.ringProcess = Gio.Subprocess.new(command, Gio.SubprocessFlags.NONE);
      return;
    } catch {
    }
  }
}



  private stopDialingSound(): void {
    if (!this.ringProcess) {
      return;
    }

    try {
      this.ringProcess.force_exit();
    } catch {
    }

    this.ringProcess = null;
  }

  private cleanup(): void {
    if (this.dialingTimeoutId !== null) {
      GLib.source_remove(this.dialingTimeoutId);
      this.dialingTimeoutId = null;
    }

    if (this.timerIntervalId !== null) {
      GLib.source_remove(this.timerIntervalId);
      this.timerIntervalId = null;
    }

    this.stopDialingSound();
  }
}

export const CallDialog = GObject.registerClass(CallDialogImpl);
