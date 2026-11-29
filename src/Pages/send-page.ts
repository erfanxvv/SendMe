import Gtk from "gi://Gtk?version=4.0";
import Gio from "gi://Gio?version=2.0";
import GLib from "gi://GLib";
import Gdk from "gi://Gdk";

import { TcpClient, TransferProgress } from "../Core/TcpClient";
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
    private deviceStatusLabel: Gtk.Label | null = null;
    private deviceStatusIcon: Gtk.Image | null = null;

    private discoveryService: DiscoveryService;

    constructor(
        discoveryService: DiscoveryService,
        pairManager: PairManager,
        tcpClient: TcpClient
    ) {
        this.discoveryService = discoveryService;
        this.pairManager = pairManager;

        const device = this.pairManager.getDevice();

        if (device) {
            this.tcpClient = tcpClient;
        }
    }

    public createSendPage(): Gtk.Widget {
        const mainBox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 20,
            margin_top: 24,
            margin_bottom: 24,
            margin_start: 32,
            margin_end: 32,
        });

        // Header
        mainBox.append(this.createHeaderSection());

        // Device status
        mainBox.append(this.createDeviceStatus());

        // Drop area
        this.dropArea = this.createDropArea();
        mainBox.append(this.dropArea);

        // File list
        mainBox.append(this.createFileList());

        // Actions
        mainBox.append(this.createActionButtons());

        // Transfer status
        mainBox.append(this.createStatusSection());

        // Drag and drop
        this.setupDragAndDrop();

        return mainBox;
    }

    // --------------------------------------------------
    // HEADER
    // --------------------------------------------------

    private createHeaderSection(): Gtk.Widget {
        const box = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 14,
            valign: Gtk.Align.CENTER,
        });

        const icon = new Gtk.Image({
            icon_name: "document-send-symbolic",
            pixel_size: 38,
        });

        icon.add_css_class("accent");

        const titleBox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 4,
            hexpand: true,
        });

        const title = new Gtk.Label({
            label: "Send Files",
            halign: Gtk.Align.START,
        });

        title.add_css_class("title-1");

        const subtitle = new Gtk.Label({
            label: "Share your files quickly and easily.",
            halign: Gtk.Align.START,
        });

        subtitle.add_css_class("dim-label");

        titleBox.append(title);
        titleBox.append(subtitle);

        box.append(icon);
        box.append(titleBox);

        return box;
    }

    // --------------------------------------------------
    // DEVICE STATUS
    // --------------------------------------------------

    private createDeviceStatus(): Gtk.Widget {
        const device = this.pairManager.getDevice();

        const frame = new Gtk.Frame();

        const box = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 12,
            margin_top: 12,
            margin_bottom: 12,
            margin_start: 14,
            margin_end: 14,
        });

        this.deviceStatusIcon = new Gtk.Image({
            icon_name: device
                ? "network-wireless-symbolic"
                : "network-wireless-disabled-symbolic",
            pixel_size: 22,
        });

        const infoBox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 3,
            hexpand: true,
        });

        const title = new Gtk.Label({
            label: device ? "Connected Device" : "No Device Connected",
            halign: Gtk.Align.START,
        });

        title.add_css_class("heading");

        this.deviceStatusLabel = new Gtk.Label({
            label: device
                ? `${device.name || "Android Device"} · ${device.ip}`
                : "Waiting for a device connection...",
            halign: Gtk.Align.START,
        });

        this.deviceStatusLabel.add_css_class("dim-label");
        this.deviceStatusLabel.add_css_class("caption");

        infoBox.append(title);
        infoBox.append(this.deviceStatusLabel);

        const statusBadge = new Gtk.Label({
            label: device ? "Online" : "Offline",
        });

        statusBadge.add_css_class(device ? "success" : "dim-label");
        statusBadge.add_css_class("caption");

        box.append(this.deviceStatusIcon);
        box.append(infoBox);
        box.append(statusBadge);

        frame.set_child(box);
        frame.add_css_class("card");

        return frame;
    }

    // --------------------------------------------------
    // DROP AREA
    // --------------------------------------------------

    private createDropArea(): Gtk.Frame {
        const content = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 12,
            halign: Gtk.Align.CENTER,
            valign: Gtk.Align.CENTER,
            margin_top: 30,
            margin_bottom: 30,
            margin_start: 20,
            margin_end: 20,
        });

        const icon = new Gtk.Image({
            icon_name: "folder-drag-accept-symbolic",
            pixel_size: 52,
        });

        icon.add_css_class("dim-label");

        const title = new Gtk.Label({
            label: "Drop your files here",
        });

        title.add_css_class("title-3");

        const subtitle = new Gtk.Label({
            label: "Drag and drop files to add them to your transfer list",
        });

        subtitle.add_css_class("dim-label");
        subtitle.add_css_class("caption");

        const chooseButton = new Gtk.Button({
            label: "Browse Files",
            icon_name: "folder-open-symbolic",
            halign: Gtk.Align.CENTER,
        });

        chooseButton.add_css_class("pill");
        chooseButton.add_css_class("suggested-action");

        chooseButton.connect("clicked", () => {
            this.chooseFiles();
        });

        content.append(icon);
        content.append(title);
        content.append(subtitle);
        content.append(chooseButton);

        const frame = new Gtk.Frame({
            child: content,
        });

        frame.add_css_class("drop-area");

        return frame;
    }

    // --------------------------------------------------
    // FILE LIST
    // --------------------------------------------------

    private createFileList(): Gtk.Widget {
        const container = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 12,
        });

        // List header
        const header = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 8,
        });

        const title = new Gtk.Label({
            label: "Selected Files",
            halign: Gtk.Align.START,
            hexpand: true,
        });

        title.add_css_class("title-3");

        this.fileCountLabel = new Gtk.Label({
            label: "0 files",
        });

        this.fileCountLabel.add_css_class("dim-label");
        this.fileCountLabel.add_css_class("caption");

        this.totalSizeLabel = new Gtk.Label({
            label: "0 bytes",
        });

        this.totalSizeLabel.add_css_class("dim-label");
        this.totalSizeLabel.add_css_class("caption");

        header.append(title);
        header.append(this.fileCountLabel);
        header.append(this.totalSizeLabel);

        container.append(header);

        // File list
        this.listBox = new Gtk.ListBox({
            selection_mode: Gtk.SelectionMode.NONE,
        });

        this.listBox.add_css_class("boxed-list");

        this.listBox.set_placeholder(
            new Gtk.Label({
                label: "No files selected yet",
                margin_top: 20,
                margin_bottom: 20,
            })
        );

        const scrolled = new Gtk.ScrolledWindow({
            min_content_height: 80,
            max_content_height: 260,
            hscrollbar_policy: Gtk.PolicyType.NEVER,
            vscrollbar_policy: Gtk.PolicyType.AUTOMATIC,
            child: this.listBox,
        });

        container.append(scrolled);

        // Clear button
        const footer = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            halign: Gtk.Align.END,
        });

        this.clearButton = new Gtk.Button({
            label: "Clear All",
            icon_name: "edit-clear-all-symbolic",
            sensitive: false,
        });

        this.clearButton.add_css_class("flat");

        this.clearButton.connect("clicked", () => {
            this.clearFiles();
        });

        footer.append(this.clearButton);

        container.append(footer);

        return container;
    }

    // --------------------------------------------------
    // ACTION BUTTONS
    // --------------------------------------------------

    private createActionButtons(): Gtk.Widget {
        const box = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 12,
            halign: Gtk.Align.END,
            margin_top: 4,
        });

        this.sendButton = new Gtk.Button({
            label: "Send Files",
            icon_name: "document-send-symbolic",
            sensitive: false,
            hexpand: true,
        });

        this.sendButton.add_css_class("suggested-action");
        this.sendButton.add_css_class("pill");

        this.sendButton.connect("clicked", () => {
            this.sendFiles();
        });

        box.append(this.sendButton);

        return box;
    }

    // --------------------------------------------------
    // TRANSFER STATUS
    // --------------------------------------------------

    private createStatusSection(): Gtk.Widget {
        const box = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 10,
            margin_top: 8,
        });

        this.progressBar = new Gtk.ProgressBar({
            fraction: 0,
            show_text: true,
            visible: false,
        });

        this.statusLabel = new Gtk.Label({
            label: "",
            halign: Gtk.Align.CENTER,
            wrap: true,
            visible: false,
        });

        this.statusLabel.add_css_class("dim-label");

        box.append(this.progressBar);
        box.append(this.statusLabel);

        return box;
    }

    // --------------------------------------------------
    // FILE SELECTION
    // --------------------------------------------------

    private chooseFiles(): void {
        const dialog = Gtk.FileChooserNative.new(
            "Choose Files to Send",
            null,
            Gtk.FileChooserAction.OPEN,
            "_Open",
            "_Cancel"
        );

        dialog.set_select_multiple(true);

        dialog.connect("response", (_dialog, response) => {
            if (response === Gtk.ResponseType.ACCEPT) {
                try {
                    const files = dialog.get_files();

                    const fileArray: Gio.File[] = [];

                    for (let i = 0; i < files.get_n_items(); i++) {
                        const file = files.get_item(i) as Gio.File;

                        if (file) {
                            fileArray.push(file);
                        }
                    }

                    this.addFiles(fileArray);

                } catch (error) {
                    console.error("Error selecting files:", error);

                    this.showStatus(
                        `Selection error: ${String(error)}`,
                        true
                    );
                }
            }

            dialog.destroy();
        });

        dialog.show();
    }

    // --------------------------------------------------
    // DRAG AND DROP
    // --------------------------------------------------

    private setupDragAndDrop(): void {
        if (!this.dropArea) return;

        const dropTarget = Gtk.DropTarget.new(
            Gdk.FileList.$gtype,
            Gdk.DragAction.COPY
        );

        dropTarget.connect(
            "drop",
            (
                _target: Gtk.DropTarget,
                value: Gdk.FileList,
                _x: number,
                _y: number
            ) => {
                if (value) {
                    const files = value.get_files();

                    this.addFiles(files);

                    return true;
                }

                return false;
            }
        );

        this.dropArea.add_controller(dropTarget);
    }

    // --------------------------------------------------
    // ADD FILES
    // --------------------------------------------------

    private addFiles(files: Gio.File[]): void {
        let addedCount = 0;

        for (const file of files) {
            const exists = this.selectedFiles.some(
                f => f.get_uri() === file.get_uri()
            );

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

    // --------------------------------------------------
    // REMOVE FILE
    // --------------------------------------------------

    private removeFile(file: Gio.File): void {
        const index = this.selectedFiles.findIndex(
            f => f.get_uri() === file.get_uri()
        );

        if (index !== -1) {
            this.selectedFiles.splice(index, 1);

            this.updateFileList();

            this.showStatus("File removed", false);
        }
    }

    // --------------------------------------------------
    // CLEAR FILES
    // --------------------------------------------------

    private clearFiles(): void {
        this.selectedFiles = [];

        this.updateFileList();

        this.showStatus("All files cleared", false);
    }

    // --------------------------------------------------
    // UPDATE FILE LIST
    // --------------------------------------------------

    private updateFileList(): void {
        if (!this.listBox) return;

        // Remove existing rows
        let child = this.listBox.get_first_child();

        while (child) {
            this.listBox.remove(child);
            child = this.listBox.get_first_child();
        }

        // Empty state is handled by Gtk.ListBox placeholder
        if (this.selectedFiles.length === 0) {
            this.updateFileInfo();
            return;
        }

        // Add selected files
        for (const file of this.selectedFiles) {
            const row = new Gtk.ListBoxRow({
                activatable: false,
                selectable: false,
            });

            const box = new Gtk.Box({
                orientation: Gtk.Orientation.HORIZONTAL,
                spacing: 12,
                margin_top: 10,
                margin_bottom: 10,
                margin_start: 12,
                margin_end: 12,
            });

            // Icon
            const icon = new Gtk.Image({
                icon_name: this.getFileIcon(file),
                pixel_size: 28,
            });

            // File information
            const infoBox = new Gtk.Box({
                orientation: Gtk.Orientation.VERTICAL,
                spacing: 4,
                hexpand: true,
                valign: Gtk.Align.CENTER,
            });

            const nameLabel = new Gtk.Label({
                label: file.get_basename() || "Unknown file",
                halign: Gtk.Align.START,
                ellipsize: 3,
            });

            nameLabel.add_css_class("heading");

            const sizeLabel = new Gtk.Label({
                label: this.getFileSize(file),
                halign: Gtk.Align.START,
            });

            sizeLabel.add_css_class("dim-label");
            sizeLabel.add_css_class("caption");

            infoBox.append(nameLabel);
            infoBox.append(sizeLabel);

            // Remove button
            const removeButton = new Gtk.Button({
                icon_name: "window-close-symbolic",
                tooltip_text: "Remove file",
                valign: Gtk.Align.CENTER,
            });

            removeButton.add_css_class("flat");
            removeButton.add_css_class("circular");

            removeButton.connect("clicked", () => {
                this.removeFile(file);
            });

            box.append(icon);
            box.append(infoBox);
            box.append(removeButton);

            row.set_child(box);

            this.listBox.append(row);
        }

        this.updateFileInfo();
    }

    // --------------------------------------------------
    // UPDATE FILE INFORMATION
    // --------------------------------------------------

    private updateFileInfo(): void {
        const count = this.selectedFiles.length;

        let totalSize = 0;

        for (const file of this.selectedFiles) {
            try {
                const info = file.query_info(
                    "standard::size",
                    Gio.FileQueryInfoFlags.NONE,
                    null
                );

                totalSize += info.get_size();

            } catch {
                // Ignore inaccessible files
            }
        }

        if (this.fileCountLabel) {
            this.fileCountLabel.set_label(
                count === 1 ? "1 file" : `${count} files`
            );
        }

        if (this.totalSizeLabel) {
            this.totalSizeLabel.set_label(
                this.formatSize(totalSize)
            );
        }

        if (this.clearButton) {
            this.clearButton.set_sensitive(count > 0);
        }

        if (this.sendButton) {
            this.sendButton.set_sensitive(
                count > 0 && this.pairManager.getDevice() !== null
            );
        }
    }

    // --------------------------------------------------
    // SEND FILES
    // --------------------------------------------------

    private async sendFiles(): Promise<void> {
        if (this.selectedFiles.length === 0) {
            this.showStatus("No files selected", true);
            return;
        }

        const device = this.pairManager.getDevice();

        if (!device) {
            this.showStatus("No device connected", true);
            return;
        }

        if (!this.tcpClient) {
            this.tcpClient = new TcpClient(device);
        }

        this.tcpClient.setDevice(device);

        const filesToSend = [...this.selectedFiles];

        if (this.sendButton) {
            this.sendButton.set_sensitive(false);
            this.sendButton.set_label("Sending...");
        }

        if (this.progressBar) {
            this.progressBar.set_visible(true);
            this.progressBar.set_fraction(0);
            this.progressBar.set_text("Connecting...");
        }

        try {
            this.showStatus("Connecting to Android...", false);

            await this.tcpClient.sendFiles(
                filesToSend,
                (progress: TransferProgress) => {
                    this.updateTransferProgress(progress);
                }
            );

            if (this.progressBar) {
                this.progressBar.set_fraction(1);
                this.progressBar.set_text("Complete");
            }

            this.showStatus(
                "Files sent successfully!",
                false
            );

            this.selectedFiles = [];

            this.updateFileList();

        } catch (error) {
            console.error("Error sending files:", error);

            const message = error instanceof Error
                ? error.message
                : String(error);

            this.showStatus(
                `Transfer failed: ${message}`,
                true
            );

        } finally {
            if (this.sendButton) {
                this.sendButton.set_label("Send Files");

                this.sendButton.set_sensitive(
                    this.selectedFiles.length > 0 &&
                    this.pairManager.getDevice() !== null
                );
            }

            if (
                this.progressBar &&
                this.selectedFiles.length === 0
            ) {
                this.progressBar.set_visible(false);
                this.progressBar.set_fraction(0);
            }
        }
    }

    // --------------------------------------------------
    // FILE ICON
    // --------------------------------------------------

    private getFileIcon(file: Gio.File): string {
        try {
            const info = file.query_info(
                "standard::content-type",
                Gio.FileQueryInfoFlags.NONE,
                null
            );

            const mimeType = info.get_content_type();

            if (mimeType) {
                if (mimeType.startsWith("image/")) {
                    return "image-x-generic-symbolic";
                }

                if (mimeType.startsWith("video/")) {
                    return "video-x-generic-symbolic";
                }

                if (mimeType.startsWith("audio/")) {
                    return "audio-x-generic-symbolic";
                }

                if (mimeType.startsWith("text/")) {
                    return "text-x-generic-symbolic";
                }

                if (mimeType.includes("pdf")) {
                    return "application-pdf-symbolic";
                }

                if (
                    mimeType.includes("zip") ||
                    mimeType.includes("compress")
                ) {
                    return "package-x-generic-symbolic";
                }

                if (mimeType.includes("executable")) {
                    return "application-x-executable-symbolic";
                }
            }

        } catch {
            // Ignore
        }

        return "document-symbolic";
    }

    // --------------------------------------------------
    // FILE SIZE
    // --------------------------------------------------

    private getFileSize(file: Gio.File): string {
        try {
            const info = file.query_info(
                "standard::size",
                Gio.FileQueryInfoFlags.NONE,
                null
            );

            return this.formatSize(info.get_size());

        } catch {
            return "Unknown size";
        }
    }

    private formatSize(size: number): string {
        if (size === 0) return "0 bytes";

        const units = ["bytes", "KB", "MB", "GB", "TB"];

        const index = Math.min(
            Math.floor(Math.log(size) / Math.log(1024)),
            units.length - 1
        );

        return `${(size / Math.pow(1024, index)).toFixed(1)} ${units[index]}`;
    }

    // --------------------------------------------------
    // STATUS
    // --------------------------------------------------

    private showStatus(
        message: string,
        isError: boolean = false
    ): void {
        if (!this.statusLabel) return;

        this.statusLabel.set_label(message);
        this.statusLabel.set_visible(!!message);

        this.statusLabel.remove_css_class("error");

        if (isError) {
            this.statusLabel.add_css_class("error");
        }
    }

    // --------------------------------------------------
    // TRANSFER PROGRESS
    // --------------------------------------------------

    private updateTransferProgress(
        progress: TransferProgress
    ): void {
        if (this.progressBar) {
            this.progressBar.set_visible(true);

            this.progressBar.set_fraction(
                progress.percent / 100
            );

            this.progressBar.set_text(
                `${progress.percent.toFixed(1)}%`
            );
        }

        const sent = this.formatSize(progress.totalSent);
        const total = this.formatSize(progress.totalSize);
        const speed = `${this.formatSize(progress.speed)}/s`;

        this.showStatus(
            `Sending ${progress.fileName} · ` +
            `File ${progress.fileIndex}/${progress.fileCount} · ` +
            `${sent} / ${total} · ${speed}`,
            false
        );
    }

    // --------------------------------------------------
    // CLEANUP
    // --------------------------------------------------

    public cleanup(): void {
        if (this.tcpClient) {
            this.tcpClient.stopFileServer();
            this.tcpClient = null;
        }
    }
}