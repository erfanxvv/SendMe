import Gtk from "gi://Gtk?version=4.0";
import Gio from "gi://Gio?version=2.0";
import GLib from "gi://GLib";
import Gdk from "gi://Gdk";
import { TcpClient } from "../Core/TcpClient";
import { PairManager } from "../Core/PairManager";
import { DiscoveryService } from "../Core/discoveryService";

export class SendPage {
  private pairManager: PairManager;
  private tcpClient: TcpClient | null = null;
  private selectedFiles: Gio.File[] = [];
  private progressBar: Gtk.ProgressBar | null = null;
  private statusLabel: Gtk.Label | null = null;
  private sendButton: Gtk.Button | null = null;
  private listBox: Gtk.ListBox | null = null;
  private dropArea: Gtk.Frame | null = null;
  private totalSizeLabel: Gtk.Label | null = null;
  private fileCountLabel: Gtk.Label | null = null;
  private clearButton: Gtk.Button | null = null;
  private mainBox: Gtk.Box | null = null;
  private discoveryService: DiscoveryService;

  constructor(discoveryService: DiscoveryService, pairManager: PairManager,tcpClient: TcpClient) {
    this.discoveryService = discoveryService;
    this.pairManager = pairManager;
    
    // Initialize TCP client with the paired device if available
    const device = this.pairManager.getDevice();
    if (device) {
      this.tcpClient = tcpClient;
    }
  }

  public createSendPage(): Gtk.Widget {
    this.mainBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 18,
      margin_top: 24,
      margin_bottom: 24,
      margin_start: 24,
      margin_end: 24,
    });

    // Header section
    const headerBox = this.createHeaderSection();
    this.mainBox.append(headerBox);

    // Device status
    const deviceStatus = this.createDeviceStatus();
    this.mainBox.append(deviceStatus);

    // Drop area
    this.dropArea = this.createDropArea();
    this.mainBox.append(this.dropArea);

    // File list
    const listBox = this.createFileList();
    this.mainBox.append(listBox);

    // Action buttons
    const actionBox = this.createActionButtons();
    this.mainBox.append(actionBox);

    // Progress and status
    const statusBox = this.createStatusSection();
    this.mainBox.append(statusBox);

    // Setup drag and drop
    this.setupDragAndDrop();

    return this.mainBox;
  }

  private createHeaderSection(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
      halign: Gtk.Align.CENTER,
    });

    const icon = new Gtk.Image({
      icon_name: "document-send-symbolic",
      pixel_size: 48,
    });
    icon.add_css_class("accent");

    const titleBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 4,
    });

    const title = new Gtk.Label({
      label: "Send Files",
      halign: Gtk.Align.START,
    });
    title.add_css_class("title-1");

    const subtitle = new Gtk.Label({
      label: "Share files with your connected device",
      halign: Gtk.Align.START,
    });
    subtitle.add_css_class("dim-label");

    titleBox.append(title);
    titleBox.append(subtitle);

    box.append(icon);
    box.append(titleBox);

    return box;
  }

  private createDeviceStatus(): Gtk.Widget {
    const device = this.pairManager.getDevice();
    
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
      margin_bottom: 12,
    });
    box.add_css_class("card");

    const statusIcon = new Gtk.Image({
      icon_name: device ? "network-wireless-symbolic" : "network-wireless-disabled-symbolic",
      pixel_size: 16,
    });

    const statusLabel = new Gtk.Label({
      label: device ? `Connected to ${device.ip}${device.name ? ` (${device.name})` : ''}` : "No device connected",
      halign: Gtk.Align.START,
    });
    statusLabel.add_css_class("dim-label");

    const statusBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 6,
    });
    statusBox.append(statusIcon);
    statusBox.append(statusLabel);

    if (device) {
      const infoLabel = new Gtk.Label({
        label: "● Online",
        halign: Gtk.Align.END,
        hexpand: true,
      });
      infoLabel.add_css_class("accent");
      box.append(statusBox);
      box.append(infoLabel);
    } else {
      box.append(statusBox);
    }

    return box;
  }

  private createDropArea(): Gtk.Frame {
    const dropContent = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
      valign: Gtk.Align.CENTER,
      halign: Gtk.Align.CENTER,
      margin_top: 32,
      margin_bottom: 32,
    });

    const icon = new Gtk.Image({
      icon_name: "folder-drag-accept-symbolic",
      pixel_size: 48,
    });
    icon.add_css_class("dim-label");

    const label = new Gtk.Label({
      label: "Drop files here or click 'Choose Files'",
    });
    label.add_css_class("dim-label");

    const hintLabel = new Gtk.Label({
      label: "Supported: any file type",
    });
    hintLabel.add_css_class("dim-label");
    hintLabel.add_css_class("caption");

    dropContent.append(icon);
    dropContent.append(label);
    dropContent.append(hintLabel);

    const frame = new Gtk.Frame({
      child: dropContent,
    });
    frame.add_css_class("drop-area");

    return frame;
  }

  private createFileList(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
      margin_top: 8,
    });

    // Header with file count and total size
    const headerBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    this.fileCountLabel = new Gtk.Label({
      label: "No files selected",
      halign: Gtk.Align.START,
      hexpand: true,
    });
    this.fileCountLabel.add_css_class("dim-label");

    this.totalSizeLabel = new Gtk.Label({
      label: "0 bytes",
      halign: Gtk.Align.END,
    });
    this.totalSizeLabel.add_css_class("dim-label");

    headerBox.append(this.fileCountLabel);
    headerBox.append(this.totalSizeLabel);
    box.append(headerBox);

    // List of files
    this.listBox = new Gtk.ListBox({
      selection_mode: Gtk.SelectionMode.SINGLE,
    });
    this.listBox.add_css_class("boxed-list");

    // Add empty state
    const emptyRow = new Gtk.ListBoxRow();
    const emptyLabel = new Gtk.Label({
      label: "No files selected",
      margin_top: 16,
      margin_bottom: 16,
    });
    emptyLabel.add_css_class("dim-label");
    emptyRow.set_child(emptyLabel);
    this.listBox.append(emptyRow);

    // Connect selection for removing files
    this.listBox.connect("row-activated", (_listbox: Gtk.ListBox, row: Gtk.ListBoxRow) => {
      this.removeFile(row);
    });

    box.append(this.listBox);

    // Clear all button
    const clearBox = new Gtk.Box({
      halign: Gtk.Align.END,
      margin_top: 8,
    });

    this.clearButton = new Gtk.Button({
      label: "Clear All",
      icon_name: "edit-clear-all-symbolic",
      sensitive: false,
    });
    this.clearButton.add_css_class("flat");
    this.clearButton.add_css_class("pill");
    this.clearButton.connect("clicked", () => {
      this.clearFiles();
    });

    clearBox.append(this.clearButton);
    box.append(clearBox);

    return box;
  }

  private createActionButtons(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
      halign: Gtk.Align.CENTER,
      margin_top: 16,
    });

    // Choose Files button
    const chooseButton = new Gtk.Button({
      label: "Choose Files",
      icon_name: "document-open-symbolic",
    });
    chooseButton.add_css_class("pill");
    chooseButton.connect("clicked", () => {
      this.chooseFiles();
    });

    // Send button
    this.sendButton = new Gtk.Button({
      label: "Send Files",
      icon_name: "document-send-symbolic",
      sensitive: false,
    });
    this.sendButton.add_css_class("suggested-action");
    this.sendButton.add_css_class("pill");
    this.sendButton.connect("clicked", () => {
      this.sendFiles();
    });

    box.append(chooseButton);
    box.append(this.sendButton);

    return box;
  }

  private createStatusSection(): Gtk.Widget {
    const box = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
      margin_top: 12,
    });

    // Progress bar
    this.progressBar = new Gtk.ProgressBar({
      fraction: 0.0,
      show_text: true,
      visible: false,
    });

    // Status label
    this.statusLabel = new Gtk.Label({
      label: "",
      halign: Gtk.Align.CENTER,
      visible: false,
    });
    this.statusLabel.add_css_class("dim-label");

    box.append(this.progressBar);
    box.append(this.statusLabel);

    return box;
  }

  private setupDragAndDrop(): void {
    if (!this.dropArea) return;

    const dropTarget = Gtk.DropTarget.new(Gdk.FileList.$gtype, Gdk.DragAction.COPY);

    dropTarget.connect("drop", (_target: Gtk.DropTarget, value: Gdk.FileList, _x: number, _y: number) => {
      if (value) {
        const files = value.get_files();
        this.addFiles(files);
        return true;
      }
      return false;
    });

    this.dropArea.add_controller(dropTarget);
  }

  private chooseFiles(): void {
    const dialog = new Gtk.FileDialog({
      title: "Choose Files to Send",
      modal: true,
      accept_label: "Select",
    });

    dialog.open_multiple(null, null, (_dialog: Gtk.FileDialog, result: any) => {
      try {
        const files = dialog.open_multiple_finish(result);
        if (files && files.get_n_items() > 0) {
          const fileArray: Gio.File[] = [];
          for (let i = 0; i < files.get_n_items(); i++) {
            const file = files.get_item(i) as Gio.File;
            if (file) {
              fileArray.push(file);
            }
          }
          this.addFiles(fileArray);
        }
      } catch (error) {
        console.error("Error selecting files:", error);
        this.showStatus("Error selecting files", true);
      }
    });
  }

  private addFiles(files: Gio.File[]): void {
    // Check if device is connected
    if (!this.pairManager.getDevice()) {
      this.showStatus("No device connected. Please wait for discovery.", true);
      return;
    }

    let addedCount = 0;
    
    for (const file of files) {
      // Check if file already exists in list
      const exists = this.selectedFiles.some(f => {
        try {
          return f.get_path() === file.get_path();
        } catch {
          return false;
        }
      });
      if (!exists) {
        this.selectedFiles.push(file);
        addedCount++;
      }
    }

    if (addedCount > 0) {
      this.updateFileList();
      this.showStatus(`Added ${addedCount} file(s)`, false);
    } else {
      this.showStatus("Files already in list", false);
    }
  }

  private removeFile(row: Gtk.ListBoxRow): void {
    const indexData = row.get_data("index");
    if (indexData !== null && typeof indexData === 'number') {
      if (indexData < this.selectedFiles.length) {
        this.selectedFiles.splice(indexData, 1);
        this.updateFileList();
        this.showStatus("File removed", false);
      }
    }
  }

  private clearFiles(): void {
    this.selectedFiles = [];
    this.updateFileList();
    this.showStatus("Cleared all files", false);
  }

  private updateFileList(): void {
    if (!this.listBox) return;

    // Clear existing rows
    let child = this.listBox.get_first_child();
    while (child) {
      this.listBox.remove(child);
      child = this.listBox.get_first_child();
    }

    if (this.selectedFiles.length === 0) {
      // Show empty state
      const emptyRow = new Gtk.ListBoxRow();
      const emptyLabel = new Gtk.Label({
        label: "No files selected",
        margin_top: 16,
        margin_bottom: 16,
      });
      emptyLabel.add_css_class("dim-label");
      emptyRow.set_child(emptyLabel);
      this.listBox.append(emptyRow);
      
      // Disable send button
      if (this.sendButton) {
        this.sendButton.set_sensitive(false);
      }
      
      // Update labels
      this.updateFileInfo();
      return;
    }

    // Enable send button
    if (this.sendButton) {
      this.sendButton.set_sensitive(true);
    }

    // Add files to list
    this.selectedFiles.forEach((file, index) => {
      const row = new Gtk.ListBoxRow();
      row.add_css_class("file-row");

      // Store index for removal
      row.set_data("index", index);

      const box = new Gtk.Box({
        orientation: Gtk.Orientation.HORIZONTAL,
        spacing: 12,
        margin_start: 12,
        margin_end: 12,
        margin_top: 8,
        margin_bottom: 8,
      });

      // File icon
      const icon = new Gtk.Image({
        icon_name: this.getFileIcon(file),
        pixel_size: 24,
      });

      // File info
      const infoBox = new Gtk.Box({
        orientation: Gtk.Orientation.VERTICAL,
        spacing: 2,
        hexpand: true,
      });

      const nameLabel = new Gtk.Label({
        label: file.get_basename() || "Unknown",
        xalign: 0,
      });
      nameLabel.add_css_class("file-name");

      const sizeLabel = new Gtk.Label({
        label: this.getFileSize(file),
        xalign: 0,
      });
      sizeLabel.add_css_class("dim-label");
      sizeLabel.add_css_class("caption");

      infoBox.append(nameLabel);
      infoBox.append(sizeLabel);

      // Remove button
      const removeBtn = new Gtk.Button({
        icon_name: "window-close-symbolic",
        tooltip_text: "Remove from list",
      });
      removeBtn.add_css_class("flat");
      removeBtn.add_css_class("circular");
      removeBtn.connect("clicked", () => {
        this.removeFile(row);
      });

      box.append(icon);
      box.append(infoBox);
      box.append(removeBtn);

      row.set_child(box);
      this.listBox!.append(row);
    });

    this.updateFileInfo();
  }

  private updateFileInfo(): void {
    const count = this.selectedFiles.length;
    let totalSize = 0;
    
    this.selectedFiles.forEach(file => {
      try {
        const info = file.query_info("standard::size", Gio.FileQueryInfoFlags.NONE, null);
        if (info) {
          totalSize += info.get_size();
        }
      } catch (e) {
        // Ignore
      }
    });

    // Update file count label
    if (this.fileCountLabel) {
      this.fileCountLabel.set_label(count === 0 ? "No files selected" : `${count} file(s) selected`);
    }

    // Update total size
    if (this.totalSizeLabel) {
      this.totalSizeLabel.set_label(count === 0 ? "0 bytes" : this.formatSize(totalSize));
    }

    // Update clear button sensitivity
    if (this.clearButton) {
      this.clearButton.set_sensitive(count > 0);
    }
  }

  private async sendFiles(): Promise<void> {
    if (this.selectedFiles.length === 0) {
      this.showStatus("No files selected", true);
      return;
    }

    // Initialize TCP client with the paired device
    const device = this.pairManager.getDevice();
    if (!device) {
      this.showStatus("No device connected. Please wait for discovery.", true);
      return;
    }

    if (!this.tcpClient) {
      this.tcpClient = new TcpClient(device);
    }

    // Disable send button during transfer
    if (this.sendButton) {
      this.sendButton.set_sensitive(false);
      this.sendButton.set_label("Sending...");
    }

    // Show progress
    if (this.progressBar) {
      this.progressBar.set_visible(true);
      this.progressBar.set_fraction(0.0);
      this.progressBar.set_text("Connecting...");
    }

    try {
      this.showStatus("Sending files...", false);

      // Progress simulation
      const progressInterval = setInterval(() => {
        if (this.progressBar) {
          const current = this.progressBar.get_fraction();
          const increment = (0.1 + Math.random() * 0.2) / (this.selectedFiles.length + 1);
          const newValue = Math.min(current + increment, 0.95);
          this.progressBar.set_fraction(newValue);
          this.progressBar.set_text(`${Math.round(newValue * 100)}%`);
        }
      }, 500);

      // Send files
      await this.tcpClient.sendFiles(this.selectedFiles);

      // Clear progress interval
      clearInterval(progressInterval);

      // Complete progress
      if (this.progressBar) {
        this.progressBar.set_fraction(1.0);
        this.progressBar.set_text("Complete!");
      }

      this.showStatus("✅ Files sent successfully!", false);

      // Clear files after successful send
      setTimeout(() => {
        this.clearFiles();
        if (this.progressBar) {
          this.progressBar.set_visible(false);
          this.progressBar.set_fraction(0.0);
        }
        if (this.sendButton) {
          this.sendButton.set_sensitive(true);
          this.sendButton.set_label("Send Files");
        }
        this.showStatus("", false);
      }, 2000);

    } catch (error) {
      console.error("Error sending files:", error);
      
      if (this.progressBar) {
        this.progressBar.set_visible(false);
        this.progressBar.set_fraction(0.0);
      }
      
      this.showStatus(`❌ Error: ${error}`, true);
      
      if (this.sendButton) {
        this.sendButton.set_sensitive(true);
        this.sendButton.set_label("Send Files");
      }
    }
  }

  private getFileIcon(file: Gio.File): string {
    try {
      const info = file.query_info(
        "standard::content-type",
        Gio.FileQueryInfoFlags.NONE,
        null
      );
      if (info) {
        const mimeType = info.get_content_type();
        
        if (mimeType) {
          if (mimeType.startsWith("image/")) return "image-x-generic-symbolic";
          if (mimeType.startsWith("video/")) return "video-x-generic-symbolic";
          if (mimeType.startsWith("audio/")) return "audio-x-generic-symbolic";
          if (mimeType.startsWith("text/")) return "text-x-generic-symbolic";
          if (mimeType.includes("pdf")) return "application-pdf-symbolic";
          if (mimeType.includes("zip") || mimeType.includes("compress")) return "package-x-generic-symbolic";
          if (mimeType.includes("executable") || mimeType.includes("shellscript")) return "application-x-executable-symbolic";
        }
      }
    } catch (e) {
      // Ignore
    }
    
    return "document-symbolic";
  }

  private getFileSize(file: Gio.File): string {
    try {
      const info = file.query_info("standard::size", Gio.FileQueryInfoFlags.NONE, null);
      if (info) {
        const size = info.get_size();
        return this.formatSize(size);
      }
      return "Unknown size";
    } catch (e) {
      return "Unknown size";
    }
  }

  private formatSize(size: number): string {
    if (size === 0) return "0 bytes";
    const units = ["bytes", "KB", "MB", "GB", "TB"];
    const k = 1024;
    const i = Math.floor(Math.log(size) / Math.log(k));
    const formattedSize = (size / Math.pow(k, i)).toFixed(1);
    return `${formattedSize} ${units[i]}`;
  }

  private showStatus(message: string, isError: boolean = false): void {
    if (this.statusLabel) {
      this.statusLabel.set_label(message);
      this.statusLabel.set_visible(!!message);
      
      this.statusLabel.remove_css_class("error");
      
      if (isError) {
        this.statusLabel.add_css_class("error");
      }
      this.statusLabel.add_css_class("dim-label");
    }
  }

  // Cleanup method
  public cleanup(): void {
    if (this.tcpClient) {
      this.tcpClient.stopFileServer();
      this.tcpClient = null;
    }
  }
}