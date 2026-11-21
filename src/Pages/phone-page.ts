import Adw from "@girs/adw-1";
import Gtk from "gi://Gtk?version=4.0";

import { CallDialog } from "./call";
import { TcpClient } from "../Core/TcpClient";
import { PhoneRecentModel } from "../Core/Models/PhoneRecentModel";

export class PhonePage {
  private tcpClient: TcpClient;

  constructor(
    private readonly parentWindow: Gtk.Window,
    tcpClient: TcpClient
  ) {
    this.tcpClient = tcpClient;
  }

  public createPhonePage(): Gtk.Widget {
    const page = new Adw.PreferencesPage();

    // -------------------------
    // Quick Dial
    // -------------------------

    const dialerGroup = new Adw.PreferencesGroup({
      title: "Quick Dial",
    });

    const numberRow = new Adw.EntryRow({
      title: "Phone Number",
    });

    const callButton = new Gtk.Button({
      icon_name: "call-start-symbolic",
      css_classes: ["success", "circular"],
      valign: Gtk.Align.CENTER,
    });

    callButton.connect("clicked", () => {
      const phoneNumber = numberRow.text.trim();

      if (!phoneNumber) {
        return;
      }

      const dialog = new CallDialog(
        this.parentWindow,
        phoneNumber
      );

      dialog.present();
    });

    numberRow.add_suffix(callButton);
    dialerGroup.add(numberRow);

    // -------------------------
    // Call History
    // -------------------------

    const historyGroup = new Adw.PreferencesGroup({
      title: "Recent Calls",
    });

    // Loading row
    const loadingRow = new Adw.ActionRow({
      title: "Loading recent calls…",
    });

    const spinner = new Gtk.Spinner({
      spinning: true,
      valign: Gtk.Align.CENTER,
    });

    loadingRow.add_suffix(spinner);
    historyGroup.add(loadingRow);

    // Add sections to page
    page.add(dialerGroup);
    page.add(historyGroup);

    // Load recent calls asynchronously
    this.loadRecentCalls(historyGroup, loadingRow);

    return page;
  }

  // -------------------------
  // Load Recent Calls
  // -------------------------

  private async loadRecentCalls(
    group: Adw.PreferencesGroup,
    loadingRow: Adw.ActionRow
  ): Promise<void> {
    try {
      const recents = await this.tcpClient.PhoneRecent();

      group.remove(loadingRow);

      if (!recents || recents.length === 0) {
        group.add(
          new Adw.ActionRow({
            title: "No recent calls",
            subtitle: "Your call history is empty.",
          })
        );
        return;
      }

      for (const call of recents) {
        group.add(this.createCallRow(call));
      }

    } catch (error) {
      group.remove(loadingRow);

      group.add(
        new Adw.ActionRow({
          title: "Failed to load call history",
          subtitle: String(error),
        })
      );

      console.error("Phone history error:", error);
    }
  }

  // -------------------------
  // Create Call Row
  // -------------------------

  private createCallRow(
    call: PhoneRecentModel
  ): Adw.ActionRow {
    const status = this.getCallStatus(call.status);

    const row = new Adw.ActionRow({
      title: call.who && call.who !== "Unknown"
        ? call.who
        : call.phonenumber || "Unknown caller",

      subtitle: `${status.label} • ${this.formatDate(call.date)}`,
    });

    const icon = new Gtk.Image({
      icon_name: status.icon,
      css_classes: status.cssClass ? [status.cssClass] : [],
    });

    row.add_prefix(icon);

    return row;
  }

  // -------------------------
  // Call Status
  // -------------------------

  private getCallStatus(status: number): {
    label: string;
    icon: string;
    cssClass?: string;
  } {
    switch (status) {
      case 1:
        return {
          label: "Missed",
          icon: "call-missed-symbolic",
          cssClass: "error",
        };

      case 2:
        return {
          label: "Incoming",
          icon: "call-incoming-symbolic",
          cssClass: "success",
        };

      case 3:
        return {
          label: "Outgoing",
          icon: "call-outgoing-symbolic",
        };

      default:
        return {
          label: "Unknown",
          icon: "call-start-symbolic",
        };
    }
  }

  // -------------------------
  // Date Formatting
  // -------------------------

  private formatDate(date: Date): string {
    const callDate = new Date(date);

    if (Number.isNaN(callDate.getTime())) {
      return "Unknown date";
    }

    const now = new Date();

    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const callDay = new Date(
      callDate.getFullYear(),
      callDate.getMonth(),
      callDate.getDate()
    );

    const diffDays = Math.floor(
      (today.getTime() - callDay.getTime()) / 86400000
    );

    const time = callDate.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (diffDays === 0) {
      return `Today, ${time}`;
    }

    if (diffDays === 1) {
      return `Yesterday, ${time}`;
    }

    return callDate.toLocaleDateString([], {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}