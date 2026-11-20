import Gtk from "gi://Gtk?version=4.0";
import GLib from "gi://GLib";
import Gio from "gi://Gio?version=2.0";

import { TcpClient, ReceivedFile, TransferProgress } from "../Core/TcpClient";

export class ReceivePage {
  private tcpClient: TcpClient;

  private mainBox: Gtk.Box | null = null;
  private listBox: Gtk.ListBox | null = null;
  private statusLabel: Gtk.Label | null = null;

  private progressBar: Gtk.ProgressBar | null = null;

  private unsubscribeProgress: (() => void) | null = null;
  private receivedFiles: ReceivedFile[] = [];

  private unsubscribeReceived: (() => void) | null = null;

  private unsubscribeError: (() => void) | null = null;

  constructor(tcpClient: TcpClient) {
    this.tcpClient = tcpClient;

    // ReceivePage only listens to TcpClient events.
    this.unsubscribeReceived = this.tcpClient.onFileReceived((file) => {
      this.addReceivedFile(file);
    });

    this.unsubscribeError = this.tcpClient.onTransferError((error) => {
      this.showStatus(`Receive error: ${error.message}`, true);
    });

    this.unsubscribeProgress = this.tcpClient.onTransferProgress((progress) => {
      this.updateTransferProgress(progress);
    });
  }

  public createReceivePage(): Gtk.Widget {
    this.mainBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,

      spacing: 16,

      margin_top: 24,
      margin_bottom: 24,
      margin_start: 24,
      margin_end: 24,
    });

    this.mainBox.append(this.createHeader());

    this.mainBox.append(this.createStatus());

    this.mainBox.append(this.createFileList());

    return this.mainBox;
  }

  private createHeader(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,

      spacing: 12,

      halign: Gtk.Align.CENTER,
    });

    const icon = new Gtk.Image({
      icon_name: "folder-download-symbolic",

      pixel_size: 48,
    });

    const titleBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,

      spacing: 4,
    });

    const title = new Gtk.Label({
      label: "Received Files",
      halign: Gtk.Align.START,
    });

    title.add_css_class("title-1");

    const subtitle = new Gtk.Label({
      label: "Files received from connected devices",
      halign: Gtk.Align.START,
    });

    subtitle.add_css_class("dim-label");

    titleBox.append(title);
    titleBox.append(subtitle);

    box.append(icon);
    box.append(titleBox);

    return box;
  }

  private updateTransferProgress(progress: TransferProgress): void {
    if (!this.progressBar) return;

    const percent = Math.min(100, Math.max(0, progress.percent));

    this.progressBar.set_visible(true);
    this.progressBar.set_fraction(percent / 100);
    this.progressBar.set_text(`${percent.toFixed(1)}%`);

    const received = GLib.format_size(progress.fileSent);
    const total = GLib.format_size(progress.fileSize);
    const speed = GLib.format_size(Math.round(progress.speed)) + "/s";

    this.showStatus(
      `Receiving ${progress.fileName} · ` +
        `File ${progress.fileIndex}/${progress.fileCount} · ` +
        `${received} / ${total} · ${speed}`,
      false,
    );
  }

  private createStatus(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
      hexpand: true,
    });

    this.statusLabel = new Gtk.Label({
      label: "",
      halign: Gtk.Align.START,
      visible: false,
    });

    this.statusLabel.add_css_class("dim-label");

    this.progressBar = new Gtk.ProgressBar({
      show_text: true,
      hexpand: true,
      visible: false,
    });

    box.append(this.statusLabel);
    box.append(this.progressBar);

    return box;
  }
  private createFileList(): Gtk.Widget {
    this.listBox = new Gtk.ListBox({
      selection_mode: Gtk.SelectionMode.NONE,
    });

    this.listBox.add_css_class("boxed-list");

    this.showEmptyState();

    return this.listBox;
  }

  // ============================================================
  // FILE RECEIVED EVENT
  // ============================================================

 private addReceivedFile(file: ReceivedFile): void {
  this.receivedFiles.unshift(file);
  this.updateFileList();
  this.progressBar?.set_visible(false);
  this.showStatus(`Received ${file.name}`, false);
}

  private updateFileList(): void {
    if (!this.listBox) {
      return;
    }

    let child = this.listBox.get_first_child();

    while (child) {
      this.listBox.remove(child);
      child = this.listBox.get_first_child();
    }

    if (this.receivedFiles.length === 0) {
      this.showEmptyState();
      return;
    }

    for (const file of this.receivedFiles) {
      this.listBox.append(this.createFileRow(file));
    }
  }

  private showEmptyState(): void {
    if (!this.listBox) {
      return;
    }

    const row = new Gtk.ListBoxRow();

    const label = new Gtk.Label({
      label: "No files received yet",

      margin_top: 24,
      margin_bottom: 24,
    });

    label.add_css_class("dim-label");

    row.set_child(label);

    this.listBox.append(row);
  }

  private createFileRow(file: ReceivedFile): Gtk.ListBoxRow {
    const row = new Gtk.ListBoxRow();

    const box = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,

      spacing: 12,

      margin_top: 10,
      margin_bottom: 10,
      margin_start: 12,
      margin_end: 12,
    });

    const icon = new Gtk.Image({
      icon_name: this.getFileIcon(file.mime),

      pixel_size: 28,
    });

    const info = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,

      spacing: 3,

      hexpand: true,
    });

    const name = new Gtk.Label({
      label: file.name,
      xalign: 0,
    });

    name.add_css_class("file-name");

    const details = new Gtk.Label({
      label: `${GLib.format_size(file.size)} • ` + `${file.mime}`,
      xalign: 0,
    });

    details.add_css_class("dim-label");

    details.add_css_class("caption");

    info.append(name);
    info.append(details);

    const openButton = new Gtk.Button({
      label: "Open",
      icon_name: "document-open-symbolic",
    });

    openButton.add_css_class("flat");

    openButton.connect("clicked", () => {
      this.openFile(file.path);
    });

    box.append(icon);
    box.append(info);
    box.append(openButton);

    row.set_child(box);

    return row;
  }

  private openFile(path: string): void {
    try {
      const file = Gio.File.new_for_path(path);

      const uri = file.get_uri();

      Gio.AppInfo.launch_default_for_uri(uri, null);
    } catch (error) {
      console.error("Failed to open file:", error);

      this.showStatus("Could not open file", true);
    }
  }

  private getFileIcon(mime: string): string {
    if (mime.startsWith("image/")) {
      return "image-x-generic-symbolic";
    }

    if (mime.startsWith("video/")) {
      return "video-x-generic-symbolic";
    }

    if (mime.startsWith("audio/")) {
      return "audio-x-generic-symbolic";
    }

    if (mime.startsWith("text/")) {
      return "text-x-generic-symbolic";
    }

    if (mime.includes("pdf")) {
      return "application-pdf-symbolic";
    }

    if (mime.includes("zip") || mime.includes("compress")) {
      return "package-x-generic-symbolic";
    }

    return "document-symbolic";
  }

   

  private showStatus(message: string, error: boolean): void {
    if (!this.statusLabel) {
      return;
    }

    this.statusLabel.set_label(message);

    this.statusLabel.set_visible(message.length > 0);

    this.statusLabel.remove_css_class("error");

    if (error) {
      this.statusLabel.add_css_class("error");
    }
  }

  // ============================================================
  // CLEANUP
  // ============================================================

  public cleanup(): void {
    if (this.unsubscribeReceived) {
      this.unsubscribeReceived();
      this.unsubscribeReceived = null;
    }

    if (this.unsubscribeError) {
      this.unsubscribeError();
      this.unsubscribeError = null;
    }
    if (this.unsubscribeProgress) {
      this.unsubscribeProgress();
      this.unsubscribeProgress = null;
    }
  }
}
