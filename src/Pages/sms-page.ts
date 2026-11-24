import Adw from "@girs/adw-1";
import Gtk from "gi://Gtk";
import Gio from "@girs/gio-2.0";
import GLib from "@girs/glib-2.0";
import { TcpClient, SmsMessage, DeviceInfo } from "../Core/TcpClient";
import { PairManager } from "../Core/PairManager";

export class SmsPage {
  private pairManager = new PairManager();
  private tcpClient: TcpClient | null = null;
  private messages: SmsMessage[] = [];
  private page: Adw.PreferencesPage | null = null;
  private listGroup: Adw.PreferencesGroup | null = null;
  private loadingSpinner: Gtk.Spinner | null = null;
  private refreshButton: Gtk.Button | null = null;
  private statusLabel: Gtk.Label | null = null;

  constructor(pairmanager: PairManager, tcpClient: TcpClient) {
    try {
      this.pairManager = pairmanager;
      const device = this.pairManager.getDevice();

      console.log("[SMS] pairManager.getDevice() =", device);

      if (device) {
        this.tcpClient = tcpClient;

        if (!this.tcpClient) {
          console.log("sms client")
          this.tcpClient = new TcpClient(device);
        }
      } else {
      }
    } catch (error) {}
  }

  public createSmsPage(): Gtk.Widget {
    // Create main page
    this.page = new Adw.PreferencesPage();

    this.loadSmsMessages();

    // Create compose group
    const composeGroup = this.createComposeGroup();

    // Create SMS list group
    this.listGroup = new Adw.PreferencesGroup({
      title: "Recent SMS Conversations",
    });

    // Add loading state
    this.loadingSpinner = new Gtk.Spinner({
      halign: Gtk.Align.CENTER,
      valign: Gtk.Align.CENTER,
      margin_top: 24,
      margin_bottom: 24,
    });

    // Add status label
    this.statusLabel = new Gtk.Label({
      label: "Loading messages...",
      halign: Gtk.Align.CENTER,
      margin_top: 12,
      margin_bottom: 12,
      visible: false,
    });

    // Add refresh button to list group
    const listBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
    });

    // Refresh button at top of list
    const refreshBox = new Gtk.Box({
      halign: Gtk.Align.END,
      margin_top: 8,
      margin_end: 16,
      margin_bottom: 8,
    });

    this.refreshButton = new Gtk.Button({
      label: "Refresh",
      icon_name: "view-refresh-symbolic",
      css_classes: ["flat", "pill"],
    });
    this.refreshButton.connect("clicked", () => {
      this.loadSmsMessages();
    });
    refreshBox.append(this.refreshButton);

    listBox.append(refreshBox);
    listBox.append(this.loadingSpinner);
    listBox.append(this.statusLabel);
    listBox.append(this.listGroup);

    // Add all groups to page
    this.page.add(composeGroup);

    // Add list group as a preferences group wrapper
    const listPage = new Adw.PreferencesGroup({
      title: "Recent SMS Conversations",
    });
    listPage.add(listBox);
    this.page.add(listPage);

    // Create main wrapper
    const wrapper = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 8,
      margin_bottom: 16,
    });

    wrapper.append(this.page);

    return wrapper;
  }

  private createComposeGroup(): Adw.PreferencesGroup {
    const composeGroup = new Adw.PreferencesGroup({
      title: "Compose Message",
    });

    const recipientRow = new Adw.EntryRow({
      title: "Recipient",
      text: "Enter phone number",
    });

    const messageRow = new Adw.EntryRow({
      title: "Message",
      text: "Type your message here...",
    });

    // Send button with confirmation dialog
    const sendButton = new Gtk.Button({
      label: "Send SMS",
      icon_name: "mail-send-symbolic",
      css_classes: ["suggested-action", "pill"],
      halign: Gtk.Align.END,
      margin_top: 8,
      margin_bottom: 8,
    });

    sendButton.connect("clicked", () => {
      const recipient = recipientRow.text;
      const message = messageRow.text;

      if (!recipient || !message) {
        this.showToast("Please enter both recipient and message");
        return;
      }

      // Check if device is connected
      if (!this.tcpClient || !this.pairManager.getDevice()) {
        this.showToast("No device connected. Please pair first.");
        return;
      }

      this.sendSms(recipient, message);
    });

    // Clear button
    const clearButton = new Gtk.Button({
      label: "Clear",
      icon_name: "edit-clear-symbolic",
      css_classes: ["flat", "pill"],
      halign: Gtk.Align.END,
      margin_top: 8,
      margin_bottom: 8,
    });
    clearButton.connect("clicked", () => {
      recipientRow.text = "";
      messageRow.text = "";
    });

    // Button box
    const buttonBox = new Gtk.Box({
      halign: Gtk.Align.END,
      spacing: 8,
    });
    buttonBox.append(clearButton);
    buttonBox.append(sendButton);

    composeGroup.add(recipientRow);
    composeGroup.add(messageRow);

    // Add button box as a child
    const row = new Adw.ActionRow();
    row.add_suffix(buttonBox);
    composeGroup.add(row);

    return composeGroup;
  }

  private async loadSmsMessages(): Promise<void> {
    if (!this.tcpClient) {
      console.error("[SMS] STOP: tcpClient is null");
      this.showStatus("No TCP client initialized", true);
      return;
    }

    this.showLoading(true);
    this.clearMessageList();

    try {
      this.messages = await this.tcpClient.getSmsList();

      this.populateMessageList(this.messages);

      this.showStatus(`Loaded ${this.messages.length} messages`, false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      this.showStatus(`Error: ${message}`, true);

      if (this.listGroup) {
        this.listGroup.add(
          new Adw.ActionRow({
            title: "⚠️ Failed to load messages",
            subtitle: message,
          }),
        );
      }
    } finally {
      this.showLoading(false);
    }
  }
  private populateMessageList(messages: SmsMessage[]): void {
    if (!this.listGroup) return;

    // Clear existing rows
    this.clearMessageList();

    if (messages.length === 0) {
      const emptyRow = new Adw.ActionRow({
        title: "No SMS messages found",
        subtitle: "Try refreshing or check your connection",
      });
      this.listGroup.add(emptyRow);
      return;
    }

    // Sort messages by date (newest first)
    const sortedMessages = [...messages].sort((a, b) => b.date - a.date);

    sortedMessages.forEach((sms) => {
      const row = this.createSmsRow(sms);
      this.listGroup!.add(row);
    });
  }

  private createSmsRow(sms: SmsMessage): Adw.ActionRow {
    const row = new Adw.ActionRow({
      title: sms.address,
      subtitle: sms.body,
      css_classes: ["card"],
    });

    // Add icon based on message type
    const isIncoming = sms.type === 1; // 1 = incoming, 2 = outgoing
    const iconName = isIncoming
      ? "avatar-default-symbolic"
      : "mail-send-symbolic";

    row.add_prefix(
      new Gtk.Image({
        icon_name: iconName,
        pixel_size: 32,
      }),
    );

    // Add timestamp
    const date = new Date(sms.date);
    const timeStr = date.toLocaleString();

    const timeLabel = new Gtk.Label({
      label: timeStr,
      css_classes: ["dim-label"],
      halign: Gtk.Align.END,
    });

    row.add_suffix(timeLabel);

    // Add read status indicator
    if (!sms.read) {
      const dot = new Gtk.Label({
        label: "●",
        css_classes: ["accent"],
        halign: Gtk.Align.END,
      });
      row.add_suffix(dot);
    }

    // Add click handler to view full message
    row.connect("activated", () => {
      this.showMessageDetails(sms);
    });

    return row;
  }

  private async sendSms(recipient: string, message: string): Promise<void> {
    if (!this.tcpClient) {
      this.showToast("No TCP client available");
      return;
    }

    const cleanRecipient = recipient.trim();

    const cleanMessage = message.trim();

    if (!cleanRecipient) {
      this.showToast("Recipient cannot be empty");
      return;
    }

    if (!cleanMessage) {
      this.showToast("Message cannot be empty");
      return;
    }

    try {
      this.showToast("Sending message...");

      const command = `SEND_SMS ${cleanRecipient} ${cleanMessage}`;

      console.log("Sending SMS command:", command);

      const response = await this.tcpClient.sendCommand(command);

      console.log("SMS response:", response);

      const result = JSON.parse(response);

      if (!result.ok) {
        throw new Error(result.error || "Failed to send SMS");
      }

      this.showToast("Message sent successfully!");

      // Give Android a moment to insert the
      // outgoing SMS into its SMS provider.
      setTimeout(() => {
        this.loadSmsMessages();
      }, 1500);
    } catch (error) {
      console.error("Failed to send SMS:", error);

      const message = error instanceof Error ? error.message : String(error);

      this.showToast(`Failed to send: ${message}`);
    }
  }

  private showMessageDetails(sms: SmsMessage): void {
    // Create a dialog to show full message details
    const dialog = new Gtk.Dialog({
      title: "Message Details",
      modal: true,
      resizable: false,
      default_width: 400,
    });

    const content = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_top: 16,
      margin_bottom: 16,
      margin_start: 16,
      margin_end: 16,
    });

    // From/To
    const fromBox = new Gtk.Box({
      spacing: 8,
    });
    fromBox.append(
      new Gtk.Label({
        label: sms.type === 1 ? "From:" : "To:",
        css_classes: ["dim-label"],
      }),
    );
    fromBox.append(
      new Gtk.Label({
        label: sms.address,
        css_classes: ["accent"],
      }),
    );
    content.append(fromBox);

    // Date
    const dateBox = new Gtk.Box({
      spacing: 8,
    });
    dateBox.append(
      new Gtk.Label({
        label: "Date:",
        css_classes: ["dim-label"],
      }),
    );
    dateBox.append(
      new Gtk.Label({
        label: new Date(sms.date).toLocaleString(),
      }),
    );
    content.append(dateBox);

    // Status
    const statusBox = new Gtk.Box({
      spacing: 8,
    });
    statusBox.append(
      new Gtk.Label({
        label: "Status:",
        css_classes: ["dim-label"],
      }),
    );
    statusBox.append(
      new Gtk.Label({
        label: sms.read ? "✅ Read" : "📩 Unread",
      }),
    );
    content.append(statusBox);

    // Separator
    content.append(
      new Gtk.Separator({
        margin_top: 8,
        margin_bottom: 8,
      }),
    );

    // Message body
    const messageLabel = new Gtk.Label({
      label: sms.body,
      wrap: true,
      wrap_mode: Gtk.WrapMode.WORD,
      max_width_chars: 40,
      halign: Gtk.Align.START,
    });
    content.append(messageLabel);

    dialog.get_content_area().append(content);

    // Add close button
    const closeButton = new Gtk.Button({
      label: "Close",
      css_classes: ["pill"],
    });
    closeButton.connect("clicked", () => dialog.close());

    const buttonBox = new Gtk.Box({
      halign: Gtk.Align.END,
      spacing: 8,
    });
    buttonBox.append(closeButton);
    content.append(buttonBox);

    dialog.show();
  }

  private clearMessageList(): void {
    if (!this.listGroup) return;

    let child = this.listGroup.get_first_child();

    while (child) {
      const next = child.get_next_sibling();

      this.listGroup.remove(child);

      child = next;
    }
  }

  private showLoading(loading: boolean): void {
    if (this.loadingSpinner) {
      if (loading) {
        this.loadingSpinner.start();
        this.loadingSpinner.show();
      } else {
        this.loadingSpinner.stop();
        this.loadingSpinner.hide();
      }
    }

    if (this.refreshButton) {
      this.refreshButton.sensitive = !loading;
    }
  }

  private showStatus(message: string, isError: boolean = false): void {
    if (this.statusLabel) {
      this.statusLabel.label = message;
      this.statusLabel.visible = true;

      // Update CSS class
      if (isError) {
        this.statusLabel.css_classes = ["error", "dim-label"];
      } else {
        this.statusLabel.css_classes = ["dim-label"];
      }

      // Auto-hide after 5 seconds for success messages
      if (!isError) {
        setTimeout(() => {
          if (this.statusLabel) {
            this.statusLabel.visible = false;
          }
        }, 5000);
      }
    }
  }

  private showToast(message: string): void {
    // Use Adw toast if available, or fallback to status
    try {
      const window = this.page?.get_root() as Gtk.Window;
      if (window) {
        // Try to find an AdwToastOverlay
        const children = window.get_children();
        for (const child of children) {
          if (child instanceof Adw.ToastOverlay) {
            const toast = new Adw.Toast({
              title: message,
              timeout: 3,
            });
            child.add_toast(toast);
            return;
          }
        }
      }
    } catch (e) {
      // Fallback to status label
      this.showStatus(message, false);
    }
  }

  // Cleanup method for when page is destroyed
  public cleanup(): void {
    if (this.tcpClient) {
      this.tcpClient.stopFileServer();
      this.tcpClient = null;
    }
  }
}
