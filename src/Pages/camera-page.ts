import Gtk from "gi://Gtk";
import GLib from "gi://GLib";
import Gio from "gi://Gio";
import Gdk from "gi://Gdk?version=4.0";

import { CameraStreamClient } from "../Core/CameraStreamClient";
import { TcpClient } from "../Core/TcpClient";

export class CameraPage {
  private tcpClient: TcpClient;
  private root!: string;

  private preview!: Gtk.Picture;
  private statusLabel!: Gtk.Label;
  private takeShotButton!: Gtk.Button;
  private switchCameraButton!: Gtk.Button;

  private streamClient = new CameraStreamClient();

  private previewFrame!: Gtk.Frame;
  private previewBox!: Gtk.Box;

  private streamButton!: Gtk.Button;
  private isStreaming = false;
  private isStarting = false;

  private cameraStarted = false;

  constructor(tcpClient: TcpClient) {
    this.tcpClient = tcpClient;

    const downloads =
      GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOWNLOAD) ??
      GLib.get_home_dir();

    this.root = `${downloads}/SendMe/Camera`;

    this.ensureCameraDirectory();

    this.streamClient.onPreview((jpeg) => {
      this.showPreview(jpeg);
    });

    this.streamClient.onCapture((jpeg) => {
      this.saveCapture(jpeg);
    });
  }

  // ─────────────────────────────────────────────
  // Directory
  // ─────────────────────────────────────────────

  private ensureCameraDirectory(): void {
    try {
      const dir = Gio.File.new_for_path(this.root);

      if (!dir.query_exists(null)) {
        dir.make_directory_with_parents(null);
      }
    } catch (error) {
      console.error(`[Camera] Failed to create directory: ${error}`);
    }
  }

  // ─────────────────────────────────────────────
  // UI
  // ─────────────────────────────────────────────

  public createCameraPage(): Gtk.Widget {
    const mainBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 16,
      margin_top: 20,
      margin_bottom: 20,
      margin_start: 20,
      margin_end: 20,
      hexpand: true,
      vexpand: true,
    });

    // ─── Header ─────────────────────────────────

    const header = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
      valign: Gtk.Align.CENTER,
    });

    const title = new Gtk.Label({
      label: "Camera",
      xalign: 0,
      hexpand: true,
    });

    title.add_css_class("title-2");

    this.statusLabel = new Gtk.Label({
      label: "Disconnected",
    });

    this.statusLabel.add_css_class("dim-label");

    header.append(title);
    header.append(this.statusLabel);

    // ─── Camera Preview ─────────────────────────

    this.previewFrame = new Gtk.Frame({
      hexpand: true,
      vexpand: true,
    });

    this.previewFrame.add_css_class("card");

    this.previewBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      halign: Gtk.Align.CENTER,
      valign: Gtk.Align.CENTER,
      hexpand: true,
      vexpand: true,
    });

    this.previewBox.add_css_class("camera-preview");

    const cameraIcon = new Gtk.Image({
      icon_name: "camera-photo-symbolic",
      pixel_size: 72,
    });

    cameraIcon.add_css_class("dim-label");

    const previewText = new Gtk.Label({
      label: "Camera preview",
    });

    previewText.add_css_class("title-3");
    previewText.add_css_class("dim-label");

    const previewSubtext = new Gtk.Label({
      label: "Connect to your phone to start streaming",
      wrap: true,
    });

    previewSubtext.add_css_class("dim-label");

    this.previewBox.append(cameraIcon);
    this.previewBox.append(previewText);
    this.previewBox.append(previewSubtext);

    this.previewFrame.set_child(this.previewBox);

    // ─── Picture widget ─────────────────────────

    this.preview = new Gtk.Picture({
      content_fit: Gtk.ContentFit.CONTAIN,
      hexpand: true,
      vexpand: true,
    });

    // ─── Controls ───────────────────────────────

    const controls = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
      halign: Gtk.Align.CENTER,
      valign: Gtk.Align.CENTER,
    });

    this.streamButton = new Gtk.Button({
      hexpand: false,
    });

    this.streamButton.add_css_class("suggested-action");
    this.streamButton.add_css_class("pill");

    this.updateStreamButton();

    // Switch camera button

    this.switchCameraButton = new Gtk.Button({
      label: "Switch Camera",
    });

    this.switchCameraButton.add_css_class("pill");

    const switchIcon = new Gtk.Image({
      icon_name: "camera-switch-symbolic",
    });

    const switchBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    switchBox.append(switchIcon);
    switchBox.append(new Gtk.Label({ label: "Switch Camera" }));

    this.switchCameraButton.set_child(switchBox);

    // Take shot button

    this.takeShotButton = new Gtk.Button({
      label: "Take Shot",
    });

    this.takeShotButton.add_css_class("suggested-action");
    this.takeShotButton.add_css_class("pill");

    const shotBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    shotBox.append(
      new Gtk.Image({
        icon_name: "camera-photo-symbolic",
      }),
    );

    shotBox.append(
      new Gtk.Label({
        label: "Take Shot",
      }),
    );

    this.takeShotButton.set_child(shotBox);

    // ─── Save location ──────────────────────────

    const saveLocation = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
      halign: Gtk.Align.CENTER,
    });

    saveLocation.add_css_class("dim-label");

    saveLocation.append(
      new Gtk.Image({
        icon_name: "folder-symbolic",
      }),
    );

    saveLocation.append(
      new Gtk.Label({
        label: this.root,
        selectable: true,
        ellipsize: 3,
      }),
    );

    // ─── Button events ───────────────────────────

    this.switchCameraButton.connect("clicked", () => {
      void this.switchCamera();
    });

    this.takeShotButton.connect("clicked", () => {
      void this.takeShot();
    });

    this.streamButton.connect("clicked", () => {
      void this.toggleStreaming();
    });

    // ─── Assemble page ───────────────────────────
    controls.append(this.streamButton);
    controls.append(this.switchCameraButton);
    controls.append(this.takeShotButton);

    mainBox.append(header);
    mainBox.append(this.previewFrame);
    mainBox.append(controls);
    mainBox.append(saveLocation);

    this.switchCameraButton.set_sensitive(false);
    this.takeShotButton.set_sensitive(false);

    // Start only after the complete UI is constructed.
    // GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
    //   void this.startCamera();
    //   return GLib.SOURCE_REMOVE;
    // });

    return mainBox;
  }

  private async toggleStreaming(): Promise<void> {
    if (this.isStarting) return;

    if (this.isStreaming) {
      await this.stopCamera();
      return;
    }

    this.isStarting = true;
    this.streamButton.set_sensitive(false);

    try {
      await this.startCamera();
    } finally {
      this.isStarting = false;
      this.streamButton.set_sensitive(true);
      this.updateStreamButton();
    }
  }

  private updateStreamButton(): void {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    box.append(
      new Gtk.Image({
        icon_name: this.isStreaming
          ? "media-playback-stop-symbolic"
          : "media-playback-start-symbolic",
      }),
    );

    box.append(
      new Gtk.Label({
        label: this.isStreaming ? "Stop Streaming" : "Start Streaming",
      }),
    );

    this.streamButton.set_child(box);

    if (this.isStreaming) {
      this.streamButton.remove_css_class("suggested-action");
      this.streamButton.add_css_class("destructive-action");
    } else {
      this.streamButton.remove_css_class("destructive-action");
      this.streamButton.add_css_class("suggested-action");
    }
  }

  // ─────────────────────────────────────────────
  // Preview
  // ─────────────────────────────────────────────

  private showPreview(jpeg: Uint8Array): void {
    if (!this.previewFrame || !this.preview || !this.statusLabel) {
      return;
    }

    try {
      const texture = Gdk.Texture.new_from_bytes(GLib.Bytes.new(jpeg));

      this.preview.set_paintable(texture);

      if (this.previewFrame.get_child() !== this.preview) {
        this.previewFrame.set_child(this.preview);
      }

      this.statusLabel.set_label("Streaming");
    } catch (error) {
      console.error("[Camera] Preview error:", error);
    }
  }

  // ─────────────────────────────────────────────
  // Camera Start
  // ─────────────────────────────────────────────

  private async startCamera(): Promise<void> {
    const device = this.tcpClient.getDevice();

    if (!device) {
      this.statusLabel.set_label("Disconnected");
      return;
    }

    try {
      this.statusLabel.set_label("Connecting…");

      this.cameraStarted = true;
      this.isStreaming = true;

      this.statusLabel.set_label("Streaming");
      this.updateStreamButton();

      this.switchCameraButton.set_sensitive(true);
      this.takeShotButton.set_sensitive(true);

      // Establish stream connection first.
      await this.streamClient.connect(device.ip);

      // Tell Android to start CameraX.
      const response = await this.tcpClient.sendCommand("CAMERA_START");
      const result = JSON.parse(response);

      if (!result.ok) {
        throw new Error(result.message ?? "Camera start failed");
      }

      this.cameraStarted = true;
      this.statusLabel.set_label("Starting camera…");

      console.log("[Camera] Started");
    } catch (error) {
      this.isStreaming = false;
      this.updateStreamButton();

      this.switchCameraButton.set_sensitive(false);
      this.takeShotButton.set_sensitive(false);
      this.streamClient.stop();

      this.cameraStarted = false;
      this.statusLabel.set_label("Camera unavailable");

      console.error("[Camera] Start failed:", error);
    }
  }

  // ─────────────────────────────────────────────
  // Switch Camera
  // ─────────────────────────────────────────────

  private async switchCamera(): Promise<void> {
    if (!this.cameraStarted) {
      return;
    }

    try {
      const response = await this.tcpClient.sendCommand("CAMERA_SWITCH");
      const result = JSON.parse(response);

      if (!result.ok) {
        throw new Error(result.message ?? "Switch failed");
      }

      console.log("[Camera] Camera switched");
    } catch (error) {
      console.error("[Camera] Switch failed:", error);
      this.statusLabel.set_label("Switch failed");
    }
  }

  // ─────────────────────────────────────────────
  // Capture Photo
  // ─────────────────────────────────────────────

  private async takeShot(): Promise<void> {
    if (!this.cameraStarted) {
      return;
    }

    try {
      this.statusLabel.set_label("Capturing…");

      const response = await this.tcpClient.sendCommand("CAMERA_CAPTURE");
      const result = JSON.parse(response);

      if (!result.ok) {
        throw new Error(result.message ?? "Capture failed");
      }

      console.log("[Camera] Capture requested");
    } catch (error) {
      console.error("[Camera] Capture failed:", error);
      this.statusLabel.set_label("Capture failed");
    }
  }

  // ─────────────────────────────────────────────
  // Save Captured Image
  // ─────────────────────────────────────────────

  private saveCapture(jpeg: Uint8Array): void {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

      const path = GLib.build_filenamev([this.root, `IMG_${timestamp}.jpg`]);

      GLib.file_set_contents(path, jpeg);

      this.statusLabel.set_label("Photo saved");

      console.log(`[Camera] Photo saved: ${path}`);
    } catch (error) {
      console.error("[Camera] Save failed:", error);
      this.statusLabel.set_label("Save failed");
    }
  }

  // ─────────────────────────────────────────────
  // Stop Camera
  // ─────────────────────────────────────────────

  public async stopCamera(): Promise<void> {
    this.streamClient.stop();

    if (this.cameraStarted) {
      try {
        await this.tcpClient.sendCommand("CAMERA_STOP");
        this.isStreaming = false;

        this.switchCameraButton.set_sensitive(false);
        this.takeShotButton.set_sensitive(false);

        this.updateStreamButton();
      } catch (error) {
        console.error("[Camera] Stop failed:", error);
      }
    }

    this.cameraStarted = false;

    this.preview.set_paintable(null);
    this.statusLabel.set_label("Disconnected");

    // Restore placeholder.
    if (this.previewFrame && this.previewBox) {
      this.previewFrame.set_child(this.previewBox);
    }
  }
}
