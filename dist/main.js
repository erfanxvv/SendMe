var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// node_modules/@girs/adw-1/adw-1.js
import Adw from "gi://Adw?version=1";
var adw_1_default;
var init_adw_1 = __esm({
  "node_modules/@girs/adw-1/adw-1.js"() {
    adw_1_default = Adw;
  }
});

// node_modules/@girs/adw-1/index.js
var adw_1_default2;
var init_adw_12 = __esm({
  "node_modules/@girs/adw-1/index.js"() {
    init_adw_1();
    adw_1_default2 = adw_1_default;
  }
});

// src/Pages/call.ts
import Gtk from "gi://Gtk?version=4.0";
import GLib from "gi://GLib?version=2.0";
import Gio from "gi://Gio?version=2.0";
import GObject from "gi://GObject?version=2.0";
var CallDialogImpl, CallDialog;
var init_call = __esm({
  "src/Pages/call.ts"() {
    "use strict";
    init_adw_12();
    CallDialogImpl = class extends adw_1_default2.Window {
      statusLabel;
      numberLabel;
      timerLabel;
      endButton;
      answerButton;
      dialingTimeoutId = null;
      timerIntervalId = null;
      connectedAt = null;
      ringProcess = null;
      ringLoopTimeoutId = null;
      constructor(parent, phoneNumber) {
        super({
          transient_for: parent,
          modal: true,
          title: "Call",
          default_width: 360,
          default_height: 260,
          resizable: false
        });
        const toolbarView = new adw_1_default2.ToolbarView();
        const headerBar = new adw_1_default2.HeaderBar();
        toolbarView.add_top_bar(headerBar);
        const content = new Gtk.Box({
          orientation: Gtk.Orientation.VERTICAL,
          spacing: 16,
          margin_top: 24,
          margin_bottom: 24,
          margin_start: 24,
          margin_end: 24,
          valign: Gtk.Align.CENTER,
          halign: Gtk.Align.FILL
        });
        const avatar = new Gtk.Image({
          icon_name: "avatar-default-symbolic",
          pixel_size: 72,
          halign: Gtk.Align.CENTER
        });
        this.numberLabel = new Gtk.Label({
          label: phoneNumber,
          halign: Gtk.Align.CENTER
        });
        this.numberLabel.add_css_class("title-2");
        this.statusLabel = new Gtk.Label({
          label: "Dialing...",
          halign: Gtk.Align.CENTER
        });
        this.statusLabel.add_css_class("dim-label");
        this.timerLabel = new Gtk.Label({
          label: "00:00",
          halign: Gtk.Align.CENTER,
          visible: false
        });
        this.timerLabel.add_css_class("title-3");
        const actions = new Gtk.Box({
          orientation: Gtk.Orientation.HORIZONTAL,
          spacing: 12,
          halign: Gtk.Align.CENTER,
          margin_top: 12
        });
        this.answerButton = new Gtk.Button({
          icon_name: "call-start-symbolic",
          css_classes: ["suggested-action", "circular"],
          tooltip_text: "Connect"
        });
        this.endButton = new Gtk.Button({
          icon_name: "call-stop-symbolic",
          css_classes: ["destructive-action", "circular"],
          tooltip_text: "End call"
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
      startDialing() {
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
      connectCall() {
        if (this.dialingTimeoutId !== null) {
          GLib.source_remove(this.dialingTimeoutId);
          this.dialingTimeoutId = null;
        }
        this.stopDialingSound();
        this.statusLabel.set_label("Connected");
        this.timerLabel.set_visible(true);
        this.answerButton.set_visible(false);
        this.connectedAt = Math.floor(Date.now() / 1e3);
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
      updateTimer() {
        if (this.connectedAt === null) {
          this.timerLabel.set_label("00:00");
          return;
        }
        const now = Math.floor(Date.now() / 1e3);
        const elapsed = now - this.connectedAt;
        const minutes = Math.floor(elapsed / 60).toString().padStart(2, "0");
        const seconds = (elapsed % 60).toString().padStart(2, "0");
        this.timerLabel.set_label(`${minutes}:${seconds}`);
      }
      playDialingSound() {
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
      playOneDialingSound() {
        const commands = [
          ["canberra-gtk-play", "-i", "phone-incoming-call"],
          ["paplay", "/usr/share/sounds/freedesktop/stereo/phone-incoming-call.oga"],
          ["aplay", "/usr/share/sounds/alsa/Front_Center.wav"]
        ];
        for (const command of commands) {
          try {
            this.ringProcess = Gio.Subprocess.new(command, Gio.SubprocessFlags.NONE);
            return;
          } catch {
          }
        }
      }
      stopDialingSound() {
        if (!this.ringProcess) {
          return;
        }
        try {
          this.ringProcess.force_exit();
        } catch {
        }
        this.ringProcess = null;
      }
      cleanup() {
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
    };
    CallDialog = GObject.registerClass(CallDialogImpl);
  }
});

// src/Pages/phone-page.ts
import Gtk2 from "gi://Gtk?version=4.0";
var PhonePage;
var init_phone_page = __esm({
  "src/Pages/phone-page.ts"() {
    "use strict";
    init_adw_12();
    init_call();
    PhonePage = class {
      constructor(parentWindow, tcpClient) {
        this.parentWindow = parentWindow;
        this.tcpClient = tcpClient;
      }
      parentWindow;
      tcpClient;
      createPhonePage() {
        const page = new adw_1_default2.PreferencesPage();
        const dialerGroup = new adw_1_default2.PreferencesGroup({
          title: "Quick Dial"
        });
        const numberRow = new adw_1_default2.EntryRow({
          title: "Phone Number"
        });
        const callButton = new Gtk2.Button({
          icon_name: "call-start-symbolic",
          css_classes: ["success", "circular"],
          valign: Gtk2.Align.CENTER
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
        const historyGroup = new adw_1_default2.PreferencesGroup({
          title: "Recent Calls"
        });
        const loadingRow = new adw_1_default2.ActionRow({
          title: "Loading recent calls\u2026"
        });
        const spinner = new Gtk2.Spinner({
          spinning: true,
          valign: Gtk2.Align.CENTER
        });
        loadingRow.add_suffix(spinner);
        historyGroup.add(loadingRow);
        page.add(dialerGroup);
        page.add(historyGroup);
        this.loadRecentCalls(historyGroup, loadingRow);
        return page;
      }
      // -------------------------
      // Load Recent Calls
      // -------------------------
      async loadRecentCalls(group, loadingRow) {
        try {
          const recents = await this.tcpClient.PhoneRecent();
          group.remove(loadingRow);
          if (!recents || recents.length === 0) {
            group.add(
              new adw_1_default2.ActionRow({
                title: "No recent calls",
                subtitle: "Your call history is empty."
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
            new adw_1_default2.ActionRow({
              title: "Failed to load call history",
              subtitle: String(error)
            })
          );
          console.error("Phone history error:", error);
        }
      }
      // -------------------------
      // Create Call Row
      // -------------------------
      createCallRow(call) {
        const status = this.getCallStatus(call.status);
        const row = new adw_1_default2.ActionRow({
          title: call.who && call.who !== "Unknown" ? call.who : call.phonenumber || "Unknown caller",
          subtitle: `${status.label} \u2022 ${this.formatDate(call.date)}`
        });
        const icon = new Gtk2.Image({
          icon_name: status.icon,
          css_classes: status.cssClass ? [status.cssClass] : []
        });
        row.add_prefix(icon);
        return row;
      }
      // -------------------------
      // Call Status
      // -------------------------
      getCallStatus(status) {
        switch (status) {
          case 1:
            return {
              label: "Missed",
              icon: "call-missed-symbolic",
              cssClass: "error"
            };
          case 2:
            return {
              label: "Incoming",
              icon: "call-incoming-symbolic",
              cssClass: "success"
            };
          case 3:
            return {
              label: "Outgoing",
              icon: "call-outgoing-symbolic"
            };
          default:
            return {
              label: "Unknown",
              icon: "call-start-symbolic"
            };
        }
      }
      // -------------------------
      // Date Formatting
      // -------------------------
      formatDate(date) {
        const callDate = new Date(date);
        if (Number.isNaN(callDate.getTime())) {
          return "Unknown date";
        }
        const now = /* @__PURE__ */ new Date();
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
          (today.getTime() - callDay.getTime()) / 864e5
        );
        const time = callDate.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit"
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
          minute: "2-digit"
        });
      }
    };
  }
});

// node_modules/@girs/gio-2.0/gio-2.0.js
import Gio2 from "gi://Gio?version=2.0";
var gio_2_0_default;
var init_gio_2_0 = __esm({
  "node_modules/@girs/gio-2.0/gio-2.0.js"() {
    gio_2_0_default = Gio2;
  }
});

// node_modules/@girs/gio-2.0/index.js
var gio_2_default;
var init_gio_2 = __esm({
  "node_modules/@girs/gio-2.0/index.js"() {
    init_gio_2_0();
    gio_2_default = gio_2_0_default;
  }
});

// node_modules/@girs/notify-0.7/notify-0.7.js
import Notify from "gi://Notify?version=0.7";
var notify_0_7_default;
var init_notify_0_7 = __esm({
  "node_modules/@girs/notify-0.7/notify-0.7.js"() {
    notify_0_7_default = Notify;
  }
});

// node_modules/@girs/notify-0.7/index.js
var notify_0_default;
var init_notify_0 = __esm({
  "node_modules/@girs/notify-0.7/index.js"() {
    init_notify_0_7();
    notify_0_default = notify_0_7_default;
  }
});

// node_modules/@girs/glib-2.0/glib-2.0.js
import GLib2 from "gi://GLib?version=2.0";
var glib_2_0_default;
var init_glib_2_0 = __esm({
  "node_modules/@girs/glib-2.0/glib-2.0.js"() {
    glib_2_0_default = GLib2;
  }
});

// node_modules/@girs/glib-2.0/index.js
var glib_2_default;
var init_glib_2 = __esm({
  "node_modules/@girs/glib-2.0/index.js"() {
    init_glib_2_0();
    glib_2_default = glib_2_0_default;
  }
});

// src/Core/FileManager.ts
import GLib3 from "gi://GLib";
var FileManager;
var init_FileManager = __esm({
  "src/Core/FileManager.ts"() {
    "use strict";
    init_gio_2();
    FileManager = class {
      root;
      constructor() {
        const downloads = GLib3.get_user_special_dir(GLib3.UserDirectory.DIRECTORY_DOWNLOAD) ?? GLib3.get_home_dir();
        this.root = `${downloads}/SendMe`;
        this.createFolders();
      }
      createFolders() {
        ["", "/Pictures", "/Videos", "/Audio", "/Other"].forEach((folder) => {
          GLib3.mkdir_with_parents(this.root + folder, 493);
        });
      }
      folderForMime(mime) {
        if (mime.startsWith("image/")) return "Pictures";
        if (mime.startsWith("video/")) return "Videos";
        if (mime.startsWith("audio/")) return "Audio";
        return "Other";
      }
      saveFileStream(name, mime, input, size) {
        const folder = this.folderForMime(mime);
        const path = `${this.root}/${folder}/${name}`;
        const file = gio_2_default.File.new_for_path(path);
        const output = file.replace(
          null,
          false,
          gio_2_default.FileCreateFlags.NONE,
          null
        );
        let received = 0;
        while (received < size) {
          const chunk = input.read_bytes(
            Math.min(
              64 * 1024,
              size - received
            ),
            null
          );
          const bytes = chunk.toArray();
          if (bytes.length === 0)
            break;
          output.write_all(
            bytes,
            null
          );
          received += bytes.length;
          print(
            `${name} ${received}/${size}`
          );
        }
        output.close(null);
        return path;
      }
      getHistory() {
        const result = [];
        ["Pictures", "Videos", "Audio", "Other"].forEach((folder) => {
          const dir = gio_2_default.File.new_for_path(`${this.root}/${folder}`);
          const iter = dir.enumerate_children(
            "standard::*",
            gio_2_default.FileQueryInfoFlags.NONE,
            null
          );
          let info;
          while (info = iter.next_file(null)) {
            result.push({
              name: info.get_name(),
              path: `${this.root}/${folder}/${info.get_name()}`,
              size: info.get_size(),
              type: folder
            });
          }
        });
        return result;
      }
    };
  }
});

// src/Core/paths.ts
import GLib4 from "gi://GLib?version=2.0";
import Gio3 from "gi://Gio?version=2.0";
function assetPath(name) {
  const coreDir = Gio3.File.new_for_uri(import.meta.url).get_parent();
  const root = coreDir.get_parent().get_path();
  return GLib4.build_filenamev([root, "assets", name]);
}
var init_paths = __esm({
  "src/Core/paths.ts"() {
    "use strict";
  }
});

// src/Core/TcpClient.ts
var TcpClient;
var init_TcpClient = __esm({
  "src/Core/TcpClient.ts"() {
    "use strict";
    init_gio_2();
    init_notify_0();
    init_glib_2();
    init_FileManager();
    init_paths();
    TcpClient = class _TcpClient {
      static COMMAND_PORT = 45456;
      static FILE_PORT = 45455;
      static BUFFER_SIZE = 64 * 1024;
      transferProgressCallbacks = [];
      static notifyInitialized = false;
      fileService = null;
      device = null;
      fileReceivedCallbacks = [];
      transferErrorCallbacks = [];
      fileManager;
      sessionConnection = null;
      sessionRunning = false;
      sessionStarting = false;
      deviceEventCallbacks = [];
      constructor(device) {
        if (device) {
          this.device = device;
        }
        this.fileManager = new FileManager();
        this.initializeNotifications();
        if (this.device) {
          this.startSession();
        }
      }
      // ============================================================
      // INITIALIZATION
      // ============================================================
      initializeNotifications() {
        if (!_TcpClient.notifyInitialized) {
          notify_0_default.init("SendMe");
          _TcpClient.notifyInitialized = true;
        }
      }
      setDevice(device) {
        const changed = this.device?.ip !== device.ip;
        this.device = device;
        if (changed && this.sessionConnection) {
          try {
            this.sessionConnection.close(null);
          } catch {
          }
        }
        if (!this.sessionRunning) {
          this.startSession();
        }
      }
      getDevice() {
        return this.device;
      }
      onDeviceEvent(callback) {
        this.deviceEventCallbacks.push(callback);
        return () => {
          const index = this.deviceEventCallbacks.indexOf(callback);
          if (index >= 0) {
            this.deviceEventCallbacks.splice(index, 1);
          }
        };
      }
      emitDeviceEvent(event) {
        for (const callback of [...this.deviceEventCallbacks]) {
          try {
            callback(event);
          } catch (error) {
            console.error("Device event callback error:", error);
          }
        }
      }
      // ============================================================
      // BIDIRECTIONAL EVENT SESSION
      // ============================================================
      startSession() {
        console.log(
          `startSession() called | running=${this.sessionRunning} starting=${this.sessionStarting} device=${this.device?.ip}`
        );
        if (!this.device || this.sessionRunning || this.sessionStarting) {
          console.warn("Session start blocked");
          return;
        }
        this.sessionStarting = true;
        this.sessionRunning = true;
        void this.sessionLoop();
      }
      stopSession() {
        this.sessionRunning = false;
        try {
          this.sessionConnection?.close(null);
        } catch (error) {
          console.warn("Session close error:", error);
        }
        this.sessionConnection = null;
      }
      async sessionLoop() {
        while (this.sessionRunning) {
          if (!this.device) {
            await this.delay(3e3);
            continue;
          }
          let connection = null;
          try {
            const deviceIp = this.device.ip;
            const client = new gio_2_default.SocketClient();
            console.log(`Connecting event session to ${deviceIp}...`);
            connection = await this.connectToHost(
              client,
              deviceIp,
              _TcpClient.COMMAND_PORT
            );
            this.sessionConnection = connection;
            const input = connection.get_input_stream();
            const output = connection.get_output_stream();
            await this.writeBytesAsync(
              output,
              new TextEncoder().encode("SESSION\n")
            );
            const readyLine = await this.readLineAsync(input);
            if (readyLine === null) {
              throw new Error("Android closed connection before handshake");
            }
            const ready = JSON.parse(readyLine);
            if (ready.type !== "SESSION_READY" || !ready.ok) {
              throw new Error("Invalid session handshake");
            }
            console.log("BIDIRECTIONAL SESSION CONNECTED");
            while (this.sessionRunning) {
              const line = await this.readLineAsync(input);
              if (line === null) {
                print("[SESSION] Stream EOF - Android disconnected");
                break;
              }
              if (line === "") {
                continue;
              }
              print(`[SESSION] Received raw message: ${line}`);
              try {
                const message = JSON.parse(line);
                if (message.type === "EVENT") {
                  this.emitDeviceEvent(message);
                } else {
                  console.log("Session message:", message);
                }
              } catch (error) {
                console.error("Invalid session message:", line, error);
              }
            }
          } catch (error) {
            if (this.sessionRunning) {
              console.warn("Event session disconnected:", error);
            }
          } finally {
            try {
              connection?.close(null);
            } catch {
            }
            if (this.sessionConnection === connection) {
              this.sessionConnection = null;
            }
          }
          if (this.sessionRunning) {
            await this.delay(3e3);
          }
        }
        this.sessionStarting = false;
        console.log("Event session stopped");
      }
      delay(ms) {
        return new Promise((resolve) => {
          glib_2_default.timeout_add(glib_2_default.PRIORITY_DEFAULT, ms, () => {
            resolve();
            return glib_2_default.SOURCE_REMOVE;
          });
        });
      }
      // ============================================================
      // RECEIVE EVENTS
      // ============================================================
      onFileReceived(callback) {
        this.fileReceivedCallbacks.push(callback);
        return () => {
          const index = this.fileReceivedCallbacks.indexOf(callback);
          if (index >= 0) {
            this.fileReceivedCallbacks.splice(index, 1);
          }
        };
      }
      onTransferProgress(callback) {
        this.transferProgressCallbacks.push(callback);
        return () => {
          const index = this.transferProgressCallbacks.indexOf(callback);
          if (index >= 0) {
            this.transferProgressCallbacks.splice(index, 1);
          }
        };
      }
      emitTransferProgress(progress) {
        for (const callback of [...this.transferProgressCallbacks]) {
          callback(progress);
        }
      }
      onTransferError(callback) {
        this.transferErrorCallbacks.push(callback);
        return () => {
          const index = this.transferErrorCallbacks.indexOf(callback);
          if (index >= 0) {
            this.transferErrorCallbacks.splice(index, 1);
          }
        };
      }
      emitFileReceived(file) {
        for (const callback of [...this.fileReceivedCallbacks]) {
          try {
            callback(file);
          } catch (error) {
            console.error("File received callback error:", error);
          }
        }
      }
      emitTransferError(error) {
        for (const callback of [...this.transferErrorCallbacks]) {
          try {
            callback(error);
          } catch (callbackError) {
            console.error("Transfer error callback failed:", callbackError);
          }
        }
      }
      // ============================================================
      // START RECEIVE SERVER
      // ============================================================
      startFileServer() {
        if (this.fileService) {
          console.log("TCP file server is already running");
          return;
        }
        try {
          const service = new gio_2_default.SocketService();
          service.add_inet_port(_TcpClient.FILE_PORT, null);
          service.connect(
            "incoming",
            (_service, connection) => {
              console.log("Incoming TCP file connection");
              void this.handleIncomingConnection(connection);
              return true;
            }
          );
          service.start();
          this.fileService = service;
          console.log(`TCP file server listening on port ${_TcpClient.FILE_PORT}`);
        } catch (error) {
          console.error("Failed to start TCP file server:", error);
          throw error;
        }
      }
      stopFileServer() {
        if (!this.fileService) {
          return;
        }
        try {
          this.fileService.stop();
        } catch (error) {
          console.error("Failed to stop TCP file server:", error);
        }
        this.fileService = null;
        console.log("TCP file server stopped");
      }
      isFileServerRunning() {
        return this.fileService !== null;
      }
      // ============================================================
      // INCOMING TRANSFER
      // ============================================================
      async handleIncomingConnection(connection) {
        try {
          const input = connection.get_input_stream();
          const fileCount = await this.readIntAsync(input);
          if (fileCount < 0 || fileCount > 1e4) {
            throw new Error(`Invalid file count: ${fileCount}`);
          }
          console.log(`Receiving ${fileCount} files`);
          for (let i = 0; i < fileCount; i++) {
            const name = await this.readStringAsync(input);
            const mime = await this.readStringAsync(input);
            const size = await this.readLongAsync(input);
            if (size < 0) {
              throw new Error(`Invalid file size: ${name}`);
            }
            const safeName = this.sanitizeFileName(name);
            const startTime = glib_2_default.get_monotonic_time();
            this.emitTransferProgress({
              fileName: safeName,
              fileIndex: i + 1,
              fileCount,
              fileSent: 0,
              fileSize: size,
              totalSent: 0,
              totalSize: size,
              percent: size === 0 ? 100 : 0,
              speed: 0
            });
            const filePath = await this.receiveFileWithProgress(
              safeName,
              mime,
              input,
              size,
              (received) => {
                const elapsed = Math.max(
                  1e-3,
                  (glib_2_default.get_monotonic_time() - startTime) / 1e6
                );
                this.emitTransferProgress({
                  fileName: safeName,
                  fileIndex: i + 1,
                  fileCount,
                  fileSent: received,
                  fileSize: size,
                  totalSent: received,
                  totalSize: size,
                  percent: size > 0 ? received / size * 100 : 100,
                  speed: received / elapsed
                });
              }
            );
            const receivedFile = {
              name: safeName,
              path: filePath,
              mime,
              size,
              receivedAt: Date.now()
            };
            this.emitFileReceived(receivedFile);
            this.showFileReceivedNotification(receivedFile);
            console.log(`Received successfully: ${filePath}`);
          }
          console.log("Incoming transfer finished");
        } catch (error) {
          const normalizedError = error instanceof Error ? error : new Error(String(error));
          console.error("Error receiving files:", normalizedError);
          this.emitTransferError(normalizedError);
        } finally {
          try {
            connection.close(null);
          } catch (error) {
            console.warn("Error closing connection:", error);
          }
        }
      }
      async receiveFileWithProgress(name, mime, input, size, onProgress) {
        const root = this.fileManager["root"];
        const folder = this.fileManager["folderForMime"](mime);
        const path = this.getUniqueFilePath(`${root}/${folder}`, name);
        const file = gio_2_default.File.new_for_path(path);
        const output = file.replace(null, false, gio_2_default.FileCreateFlags.NONE, null);
        let received = 0;
        let completed = false;
        let lastEmit = 0;
        try {
          while (received < size) {
            const chunkSize = Math.min(64 * 1024, size - received);
            const bytes = await this.readBytesAsync(input, chunkSize);
            if (bytes.length === 0) {
              throw new Error(`Incomplete file: ${name} (${received}/${size})`);
            }
            output.write_all(bytes, null);
            received += bytes.length;
            const now = glib_2_default.get_monotonic_time();
            if (now - lastEmit > 1e5 || received === size) {
              lastEmit = now;
              onProgress(received);
            }
          }
          completed = true;
          return path;
        } finally {
          try {
            output.close(null);
          } catch (error) {
            console.warn("Failed to close output:", error);
          }
          if (!completed) {
            try {
              file.delete(null);
            } catch {
            }
          }
        }
      }
      // ============================================================
      // SAVE RECEIVED FILE
      // ============================================================
      saveReceivedFile(originalName, mime, input, size) {
        const safeName = this.sanitizeFileName(originalName);
        const filePath = this.fileManager.saveFileStream(
          safeName,
          mime,
          input,
          size
        );
        return {
          name: safeName,
          path: filePath,
          mime,
          size,
          receivedAt: Date.now()
        };
      }
      sanitizeFileName(name) {
        const basename = glib_2_default.path_get_basename(name);
        if (!basename || basename === "." || basename === "..") {
          return "received-file";
        }
        return basename.replace(/[\x00-\x1F\x7F]/g, "_");
      }
      getUniqueFilePath(directory, fileName) {
        const originalPath = glib_2_default.build_filenamev([directory, fileName]);
        const originalFile = gio_2_default.File.new_for_path(originalPath);
        if (!originalFile.query_exists(null)) {
          return originalPath;
        }
        const dotIndex = fileName.lastIndexOf(".");
        let baseName;
        let extension;
        if (dotIndex > 0 && dotIndex < fileName.length - 1) {
          baseName = fileName.substring(0, dotIndex);
          extension = fileName.substring(dotIndex);
        } else {
          baseName = fileName;
          extension = "";
        }
        let counter = 1;
        while (true) {
          const candidateName = `${baseName} (${counter})${extension}`;
          const candidatePath = glib_2_default.build_filenamev([directory, candidateName]);
          const candidate = gio_2_default.File.new_for_path(candidatePath);
          if (!candidate.query_exists(null)) {
            return candidatePath;
          }
          counter++;
        }
      }
      // ============================================================
      // NOTIFICATION
      // ============================================================
      showFileReceivedNotification(file) {
        try {
          const notification = new notify_0_default.Notification({
            summary: "File Received",
            body: `${file.name}
${glib_2_default.format_size(file.size)}`,
            icon_name: assetPath("SendmeApp.png")
          });
          notification.add_action(
            "open",
            "Open Folder",
            () => {
              try {
                const directory = glib_2_default.path_get_dirname(file.path);
                gio_2_default.AppInfo.launch_default_for_uri(`file://${directory}`, null);
              } catch (error) {
                console.error("Failed to open download directory:", error);
              }
            },
            null
          );
          notification.show();
        } catch (error) {
          console.error("Failed to show notification:", error);
        }
      }
      // ============================================================
      // SEND FILES
      // ============================================================
      async sendFiles(files, onProgress) {
        if (!this.device) {
          throw new Error("No device set. Call setDevice() first.");
        }
        if (files.length === 0) return;
        let connection = null;
        try {
          const fileMetadata = files.map((file) => {
            const info = file.query_info(
              "standard::size,standard::content-type,standard::type",
              gio_2_default.FileQueryInfoFlags.NONE,
              null
            );
            if (info.get_file_type() !== gio_2_default.FileType.REGULAR) {
              throw new Error(
                `${file.get_basename() ?? "Unknown"} is not a regular file`
              );
            }
            const size = info.get_size();
            if (!Number.isSafeInteger(size) || size < 0) {
              throw new Error(`Invalid file size: ${file.get_basename()}`);
            }
            return {
              file,
              name: file.get_basename() ?? "unknown",
              mime: info.get_content_type() ?? "application/octet-stream",
              size
            };
          });
          const totalSize = fileMetadata.reduce(
            (total, item) => total + item.size,
            0
          );
          if (!Number.isSafeInteger(totalSize)) {
            throw new Error("Total transfer size is too large");
          }
          const client = new gio_2_default.SocketClient();
          connection = await this.connectToHost(
            client,
            this.device.ip,
            _TcpClient.FILE_PORT
          );
          const output = connection.get_output_stream();
          await this.writeIntAsync(output, files.length);
          let totalSent = 0;
          const startTime = glib_2_default.get_monotonic_time();
          for (let index = 0; index < fileMetadata.length; index++) {
            const item = fileMetadata[index];
            await this.writeStringAsync(output, item.name);
            await this.writeStringAsync(output, item.mime);
            await this.writeLongAsync(output, item.size);
            const input = await this.readFileAsync(item.file);
            let fileSent = 0;
            try {
              while (fileSent < item.size) {
                const chunkSize = Math.min(
                  _TcpClient.BUFFER_SIZE,
                  item.size - fileSent
                );
                const bytes = await this.readBytesAsync(input, chunkSize);
                if (bytes.length === 0) {
                  throw new Error(
                    `File ended unexpectedly: ${item.name} (${fileSent}/${item.size} bytes)`
                  );
                }
                await this.writeAllAsync(output, bytes);
                fileSent += bytes.length;
                totalSent += bytes.length;
                const elapsed = Math.max(
                  1e-3,
                  (glib_2_default.get_monotonic_time() - startTime) / 1e6
                );
                const speed = totalSent / elapsed;
                onProgress?.({
                  fileName: item.name,
                  fileIndex: index + 1,
                  fileCount: fileMetadata.length,
                  fileSent,
                  fileSize: item.size,
                  totalSent,
                  totalSize,
                  percent: totalSize > 0 ? totalSent / totalSize * 100 : 100,
                  speed
                });
              }
            } finally {
              input.close(null);
            }
            if (fileSent !== item.size) {
              throw new Error(
                `File size mismatch: ${item.name} (${fileSent}/${item.size})`
              );
            }
          }
          onProgress?.({
            fileName: fileMetadata[fileMetadata.length - 1].name,
            fileIndex: files.length,
            fileCount: files.length,
            fileSent: fileMetadata[fileMetadata.length - 1].size,
            fileSize: fileMetadata[fileMetadata.length - 1].size,
            totalSent,
            totalSize,
            percent: 100,
            speed: totalSent / Math.max(1e-3, (glib_2_default.get_monotonic_time() - startTime) / 1e6)
          });
          console.log("All files sent successfully");
        } catch (error) {
          console.error("Failed to send files:", error);
          throw error;
        } finally {
          try {
            connection?.close(null);
          } catch (error) {
            console.warn("Error closing send connection:", error);
          }
        }
      }
      // ============================================================
      // COMMAND TCP
      // ============================================================
      async getSmsList() {
        if (!this.device) {
          throw new Error("No device set. Call setDevice() first.");
        }
        const response = await this.sendCommand("GET_SMS");
        const json = JSON.parse(response);
        if (!json.ok) {
          throw new Error(json.error ?? "SMS request failed");
        }
        return json.messages;
      }
      async sendCommand(command) {
        if (!this.device) {
          throw new Error("No device set. Call setDevice() first.");
        }
        let connection = null;
        try {
          const client = new gio_2_default.SocketClient();
          connection = client.connect_to_host(
            this.device.ip,
            _TcpClient.COMMAND_PORT,
            null
          );
          const input = connection.get_input_stream();
          const output = connection.get_output_stream();
          this.writeBytes(output, new TextEncoder().encode(command + "\n"));
          let response = "";
          while (true) {
            const line = this.readLine(input);
            if (line === "") break;
            response += line;
          }
          return response;
        } finally {
          try {
            connection?.close(null);
          } catch {
          }
        }
      }
      // ============================================================
      // CONNECTION
      // ============================================================
      connectToHost(client, ip, port) {
        return new Promise((resolve, reject) => {
          client.connect_to_host_async(
            ip,
            port,
            null,
            (source, result) => {
              try {
                resolve(source.connect_to_host_finish(result));
              } catch (error) {
                reject(new Error(`Connection failed (${ip}:${port}): ${error}`));
              }
            }
          );
        });
      }
      async readLineAsync(input) {
        const result = [];
        while (result.length < 1024 * 1024) {
          const bytes = await this.readBytesAsync(input, 1);
          if (bytes.length === 0) {
            return result.length > 0 ? new TextDecoder().decode(new Uint8Array(result)).replace(/\r$/, "") : null;
          }
          if (bytes[0] === 10) {
            break;
          }
          result.push(bytes[0]);
        }
        if (result.length >= 1024 * 1024) {
          throw new Error("Response line is too large");
        }
        return new TextDecoder().decode(new Uint8Array(result)).replace(/\r$/, "");
      }
      readBytesAsync(input, size) {
        return new Promise((resolve, reject) => {
          input.read_bytes_async(
            size,
            glib_2_default.PRIORITY_DEFAULT,
            null,
            (source, result) => {
              try {
                const bytes = source.read_bytes_finish(result);
                resolve(new Uint8Array(bytes.toArray()));
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
      writeBytes(output, data) {
        output.write_all(data, null);
      }
      writeBytesAsync(output, data) {
        return new Promise((resolve, reject) => {
          output.write_all_async(
            data,
            glib_2_default.PRIORITY_DEFAULT,
            null,
            (source, result) => {
              try {
                source.write_all_finish(result);
                resolve();
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
      // ============================================================
      // BINARY PROTOCOL
      // ============================================================
      readExact(input, size) {
        const result = new Uint8Array(size);
        let totalRead = 0;
        while (totalRead < size) {
          const bytes = input.read_bytes(size - totalRead, null);
          const data = bytes.get_data();
          if (!data || data.length === 0) {
            throw new Error(`Unexpected end of stream (${totalRead}/${size})`);
          }
          result.set(data, totalRead);
          totalRead += data.length;
        }
        return result;
      }
      readInt(input) {
        const data = this.readExact(input, 4);
        return new DataView(data.buffer, data.byteOffset, data.byteLength).getInt32(
          0,
          false
        );
      }
      readLong(input) {
        const data = this.readExact(input, 8);
        const value = new DataView(
          data.buffer,
          data.byteOffset,
          data.byteLength
        ).getBigInt64(0, false);
        const number = Number(value);
        if (!Number.isSafeInteger(number)) {
          throw new Error(`File size is too large: ${value}`);
        }
        return number;
      }
      readString(input) {
        const length = this.readInt(input);
        if (length < 0 || length > 1024 * 1024) {
          throw new Error(`Invalid string length: ${length}`);
        }
        const data = this.readExact(input, length);
        return new TextDecoder().decode(data);
      }
      readLine(input) {
        const result = [];
        while (true) {
          const bytes = input.read_bytes(1, null).get_data();
          if (!bytes || bytes.length === 0) {
            break;
          }
          if (bytes[0] === 10) {
            break;
          }
          result.push(bytes[0]);
        }
        return new TextDecoder().decode(new Uint8Array(result));
      }
      writeInt(output, value) {
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setInt32(0, value, false);
        output.write_all(new Uint8Array(buffer), null);
      }
      writeLong(output, value) {
        const buffer = new ArrayBuffer(8);
        new DataView(buffer).setBigInt64(0, BigInt(value), false);
        output.write_all(new Uint8Array(buffer), null);
      }
      writeString(output, value) {
        const data = new TextEncoder().encode(value);
        this.writeInt(output, data.length);
        output.write_all(data, null);
      }
      // Phone
      async PhoneRecent() {
        const response = await this.sendCommand("GET_RECENTS");
        const json = JSON.parse(response);
        if (!json.ok) {
          throw new Error(json.error ?? "Failed to get recents list");
        }
        return json.recents;
      }
      // ---------------- MUSIC ----------------
      async getMusicList() {
        const response = await this.sendCommand("GET_MUSIC");
        const json = JSON.parse(response);
        if (!json.ok) {
          throw new Error(json.error ?? "Failed to get music list");
        }
        return json.songs;
      }
      async playMusicOnPhone(id) {
        const response = await this.sendCommand(`PLAY_MUSIC ${id}`);
        const json = JSON.parse(response);
        if (!json.ok) {
          throw new Error(json.error ?? "Failed to play music on phone");
        }
      }
      /**
       * Downloads an audio stream from Android into a temporary file.
       * The returned path can be opened by GStreamer.
       */
      async downloadMusic(id) {
        return this.downloadMusicResource(`STREAM_MUSIC ${id}`, `song-${id}`);
      }
      /**
       * Downloads album artwork into a temporary image file.
       */
      async downloadMusicCover(albumId) {
        return this.downloadMusicResource(
          `STREAM_COVER ${albumId}`,
          `cover-${albumId}`
        );
      }
      async downloadMusicResource(command, filename) {
        if (!this.device) {
          throw new Error("No device connected");
        }
        let connection = null;
        try {
          const client = new gio_2_default.SocketClient();
          connection = await this.connectToHost(
            client,
            this.device.ip,
            _TcpClient.COMMAND_PORT
          );
          const input = connection.get_input_stream();
          const output = connection.get_output_stream();
          await this.writeBytesAsync(
            output,
            new TextEncoder().encode(command + "\n")
          );
          const headerLine = await this.readLineAsync(input);
          if (!headerLine) {
            throw new Error("Android returned an empty stream response");
          }
          const header = JSON.parse(headerLine);
          if (!header.ok) {
            throw new Error(header.error ?? "Android stream failed");
          }
          const size = Number(header.size);
          const mimeType = String(header.mimeType ?? "application/octet-stream");
          if (!Number.isSafeInteger(size) || size <= 0 || size > 512 * 1024 * 1024) {
            throw new Error("Invalid or unsupported stream size");
          }
          const data = await this.readBinaryPayload(input, size);
          const extension = this.getMusicExtension(mimeType);
          const path = glib_2_default.build_filenamev([
            glib_2_default.get_tmp_dir(),
            `sendme-${filename}-${Date.now()}.${extension}`
          ]);
          glib_2_default.file_set_contents(path, data);
          return {
            path,
            mimeType,
            size
          };
        } finally {
          try {
            connection?.close(null);
          } catch {
          }
        }
      }
      async readBinaryPayload(input, expectedSize) {
        const result = new Uint8Array(expectedSize);
        let offset = 0;
        while (offset < expectedSize) {
          const chunkSize = Math.min(64 * 1024, expectedSize - offset);
          const chunk = await this.readBytesAsync(input, chunkSize);
          if (chunk.length === 0) {
            throw new Error(`Incomplete stream: ${offset}/${expectedSize} bytes`);
          }
          result.set(chunk, offset);
          offset += chunk.length;
        }
        return result;
      }
      readFileAsync(file) {
        return new Promise((resolve, reject) => {
          file.read_async(
            glib_2_default.PRIORITY_DEFAULT,
            null,
            (source, result) => {
              try {
                resolve(source.read_finish(result));
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
      writeAllAsync(output, data) {
        return new Promise((resolve, reject) => {
          output.write_all_async(
            data,
            glib_2_default.PRIORITY_DEFAULT,
            null,
            (source, result) => {
              try {
                source.write_all_finish(result);
                resolve();
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
      async writeIntAsync(output, value) {
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setInt32(0, value, false);
        await this.writeAllAsync(output, new Uint8Array(buffer));
      }
      async writeLongAsync(output, value) {
        if (!Number.isSafeInteger(value) || value < 0) {
          throw new Error(`Invalid file size: ${value}`);
        }
        const buffer = new ArrayBuffer(8);
        new DataView(buffer).setBigInt64(0, BigInt(value), false);
        await this.writeAllAsync(output, new Uint8Array(buffer));
      }
      async writeStringAsync(output, value) {
        const data = new TextEncoder().encode(value);
        if (data.length > 1024 * 1024) {
          throw new Error("File metadata string is too large");
        }
        await this.writeIntAsync(output, data.length);
        await this.writeAllAsync(output, data);
      }
      getMusicExtension(mimeType) {
        const extensions = {
          "audio/mpeg": "mp3",
          "audio/mp4": "m4a",
          "audio/aac": "aac",
          "audio/flac": "flac",
          "audio/ogg": "ogg",
          "audio/opus": "opus",
          "audio/wav": "wav",
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp"
        };
        return extensions[mimeType] ?? "bin";
      }
      async readExactAsync(input, size) {
        const result = new Uint8Array(size);
        let offset = 0;
        while (offset < size) {
          const chunk = await this.readBytesAsync(input, size - offset);
          if (chunk.length === 0) {
            throw new Error("Unexpected end of stream");
          }
          result.set(chunk, offset);
          offset += chunk.length;
        }
        return result;
      }
      async readIntAsync(input) {
        const data = await this.readExactAsync(input, 4);
        return new DataView(data.buffer, data.byteOffset, data.byteLength).getInt32(
          0,
          false
        );
      }
      async readLongAsync(input) {
        const data = await this.readExactAsync(input, 8);
        const value = new DataView(
          data.buffer,
          data.byteOffset,
          data.byteLength
        ).getBigInt64(0, false);
        const number = Number(value);
        if (!Number.isSafeInteger(number) || number < 0) {
          throw new Error(`Invalid file size: ${value}`);
        }
        return number;
      }
      async readStringAsync(input) {
        const length = await this.readIntAsync(input);
        if (length < 0 || length > 1024 * 1024) {
          throw new Error(`Invalid string length: ${length}`);
        }
        const data = await this.readExactAsync(input, length);
        return new TextDecoder().decode(data);
      }
    };
  }
});

// src/Pages/send-page.ts
import Gtk3 from "gi://Gtk?version=4.0";
import Gio4 from "gi://Gio?version=2.0";
import Gdk from "gi://Gdk";
var SendPage;
var init_send_page = __esm({
  "src/Pages/send-page.ts"() {
    "use strict";
    init_TcpClient();
    SendPage = class {
      pairManager;
      tcpClient = null;
      selectedFiles = [];
      progressBar = null;
      statusLabel = null;
      sendButton = null;
      listBox = null;
      dropArea = null;
      totalSizeLabel = null;
      fileCountLabel = null;
      clearButton = null;
      deviceStatusLabel = null;
      deviceStatusIcon = null;
      discoveryService;
      constructor(discoveryService, pairManager, tcpClient) {
        this.discoveryService = discoveryService;
        this.pairManager = pairManager;
        const device = this.pairManager.getDevice();
        if (device) {
          this.tcpClient = tcpClient;
        }
      }
      createSendPage() {
        const mainBox = new Gtk3.Box({
          orientation: Gtk3.Orientation.VERTICAL,
          spacing: 20,
          margin_top: 24,
          margin_bottom: 24,
          margin_start: 32,
          margin_end: 32
        });
        mainBox.append(this.createHeaderSection());
        mainBox.append(this.createDeviceStatus());
        this.dropArea = this.createDropArea();
        mainBox.append(this.dropArea);
        mainBox.append(this.createFileList());
        mainBox.append(this.createActionButtons());
        mainBox.append(this.createStatusSection());
        this.setupDragAndDrop();
        return mainBox;
      }
      // --------------------------------------------------
      // HEADER
      // --------------------------------------------------
      createHeaderSection() {
        const box = new Gtk3.Box({
          orientation: Gtk3.Orientation.HORIZONTAL,
          spacing: 14,
          valign: Gtk3.Align.CENTER
        });
        const icon = new Gtk3.Image({
          icon_name: "document-send-symbolic",
          pixel_size: 38
        });
        icon.add_css_class("accent");
        const titleBox = new Gtk3.Box({
          orientation: Gtk3.Orientation.VERTICAL,
          spacing: 4,
          hexpand: true
        });
        const title = new Gtk3.Label({
          label: "Send Files",
          halign: Gtk3.Align.START
        });
        title.add_css_class("title-1");
        const subtitle = new Gtk3.Label({
          label: "Share your files quickly and easily.",
          halign: Gtk3.Align.START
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
      createDeviceStatus() {
        const device = this.pairManager.getDevice();
        const frame = new Gtk3.Frame();
        const box = new Gtk3.Box({
          orientation: Gtk3.Orientation.HORIZONTAL,
          spacing: 12,
          margin_top: 12,
          margin_bottom: 12,
          margin_start: 14,
          margin_end: 14
        });
        this.deviceStatusIcon = new Gtk3.Image({
          icon_name: device ? "network-wireless-symbolic" : "network-wireless-disabled-symbolic",
          pixel_size: 22
        });
        const infoBox = new Gtk3.Box({
          orientation: Gtk3.Orientation.VERTICAL,
          spacing: 3,
          hexpand: true
        });
        const title = new Gtk3.Label({
          label: device ? "Connected Device" : "No Device Connected",
          halign: Gtk3.Align.START
        });
        title.add_css_class("heading");
        this.deviceStatusLabel = new Gtk3.Label({
          label: device ? `${device.name || "Android Device"} \xB7 ${device.ip}` : "Waiting for a device connection...",
          halign: Gtk3.Align.START
        });
        this.deviceStatusLabel.add_css_class("dim-label");
        this.deviceStatusLabel.add_css_class("caption");
        infoBox.append(title);
        infoBox.append(this.deviceStatusLabel);
        const statusBadge = new Gtk3.Label({
          label: device ? "Online" : "Offline"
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
      createDropArea() {
        const content = new Gtk3.Box({
          orientation: Gtk3.Orientation.VERTICAL,
          spacing: 12,
          halign: Gtk3.Align.CENTER,
          valign: Gtk3.Align.CENTER,
          margin_top: 30,
          margin_bottom: 30,
          margin_start: 20,
          margin_end: 20
        });
        const icon = new Gtk3.Image({
          icon_name: "folder-drag-accept-symbolic",
          pixel_size: 52
        });
        icon.add_css_class("dim-label");
        const title = new Gtk3.Label({
          label: "Drop your files here"
        });
        title.add_css_class("title-3");
        const subtitle = new Gtk3.Label({
          label: "Drag and drop files to add them to your transfer list"
        });
        subtitle.add_css_class("dim-label");
        subtitle.add_css_class("caption");
        const chooseButton = new Gtk3.Button({
          label: "Browse Files",
          icon_name: "folder-open-symbolic",
          halign: Gtk3.Align.CENTER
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
        const frame = new Gtk3.Frame({
          child: content
        });
        frame.add_css_class("drop-area");
        return frame;
      }
      // --------------------------------------------------
      // FILE LIST
      // --------------------------------------------------
      createFileList() {
        const container = new Gtk3.Box({
          orientation: Gtk3.Orientation.VERTICAL,
          spacing: 12
        });
        const header = new Gtk3.Box({
          orientation: Gtk3.Orientation.HORIZONTAL,
          spacing: 8
        });
        const title = new Gtk3.Label({
          label: "Selected Files",
          halign: Gtk3.Align.START,
          hexpand: true
        });
        title.add_css_class("title-3");
        this.fileCountLabel = new Gtk3.Label({
          label: "0 files"
        });
        this.fileCountLabel.add_css_class("dim-label");
        this.fileCountLabel.add_css_class("caption");
        this.totalSizeLabel = new Gtk3.Label({
          label: "0 bytes"
        });
        this.totalSizeLabel.add_css_class("dim-label");
        this.totalSizeLabel.add_css_class("caption");
        header.append(title);
        header.append(this.fileCountLabel);
        header.append(this.totalSizeLabel);
        container.append(header);
        this.listBox = new Gtk3.ListBox({
          selection_mode: Gtk3.SelectionMode.NONE
        });
        this.listBox.add_css_class("boxed-list");
        this.listBox.set_placeholder(
          new Gtk3.Label({
            label: "No files selected yet",
            margin_top: 20,
            margin_bottom: 20
          })
        );
        const scrolled = new Gtk3.ScrolledWindow({
          min_content_height: 80,
          max_content_height: 260,
          hscrollbar_policy: Gtk3.PolicyType.NEVER,
          vscrollbar_policy: Gtk3.PolicyType.AUTOMATIC,
          child: this.listBox
        });
        container.append(scrolled);
        const footer = new Gtk3.Box({
          orientation: Gtk3.Orientation.HORIZONTAL,
          halign: Gtk3.Align.END
        });
        this.clearButton = new Gtk3.Button({
          label: "Clear All",
          icon_name: "edit-clear-all-symbolic",
          sensitive: false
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
      createActionButtons() {
        const box = new Gtk3.Box({
          orientation: Gtk3.Orientation.HORIZONTAL,
          spacing: 12,
          halign: Gtk3.Align.END,
          margin_top: 4
        });
        this.sendButton = new Gtk3.Button({
          label: "Send Files",
          icon_name: "document-send-symbolic",
          sensitive: false,
          hexpand: true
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
      createStatusSection() {
        const box = new Gtk3.Box({
          orientation: Gtk3.Orientation.VERTICAL,
          spacing: 10,
          margin_top: 8
        });
        this.progressBar = new Gtk3.ProgressBar({
          fraction: 0,
          show_text: true,
          visible: false
        });
        this.statusLabel = new Gtk3.Label({
          label: "",
          halign: Gtk3.Align.CENTER,
          wrap: true,
          visible: false
        });
        this.statusLabel.add_css_class("dim-label");
        box.append(this.progressBar);
        box.append(this.statusLabel);
        return box;
      }
      // --------------------------------------------------
      // FILE SELECTION
      // --------------------------------------------------
      chooseFiles() {
        const dialog = Gtk3.FileChooserNative.new(
          "Choose Files to Send",
          null,
          Gtk3.FileChooserAction.OPEN,
          "_Open",
          "_Cancel"
        );
        dialog.set_select_multiple(true);
        dialog.connect("response", (_dialog, response) => {
          if (response === Gtk3.ResponseType.ACCEPT) {
            try {
              const files = dialog.get_files();
              const fileArray = [];
              for (let i = 0; i < files.get_n_items(); i++) {
                const file = files.get_item(i);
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
      setupDragAndDrop() {
        if (!this.dropArea) return;
        const dropTarget = Gtk3.DropTarget.new(
          Gdk.FileList.$gtype,
          Gdk.DragAction.COPY
        );
        dropTarget.connect(
          "drop",
          (_target, value, _x, _y) => {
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
      addFiles(files) {
        let addedCount = 0;
        for (const file of files) {
          const exists = this.selectedFiles.some(
            (f) => f.get_uri() === file.get_uri()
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
      removeFile(file) {
        const index = this.selectedFiles.findIndex(
          (f) => f.get_uri() === file.get_uri()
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
      clearFiles() {
        this.selectedFiles = [];
        this.updateFileList();
        this.showStatus("All files cleared", false);
      }
      // --------------------------------------------------
      // UPDATE FILE LIST
      // --------------------------------------------------
      updateFileList() {
        if (!this.listBox) return;
        let child = this.listBox.get_first_child();
        while (child) {
          this.listBox.remove(child);
          child = this.listBox.get_first_child();
        }
        if (this.selectedFiles.length === 0) {
          this.updateFileInfo();
          return;
        }
        for (const file of this.selectedFiles) {
          const row = new Gtk3.ListBoxRow({
            activatable: false,
            selectable: false
          });
          const box = new Gtk3.Box({
            orientation: Gtk3.Orientation.HORIZONTAL,
            spacing: 12,
            margin_top: 10,
            margin_bottom: 10,
            margin_start: 12,
            margin_end: 12
          });
          const icon = new Gtk3.Image({
            icon_name: this.getFileIcon(file),
            pixel_size: 28
          });
          const infoBox = new Gtk3.Box({
            orientation: Gtk3.Orientation.VERTICAL,
            spacing: 4,
            hexpand: true,
            valign: Gtk3.Align.CENTER
          });
          const nameLabel = new Gtk3.Label({
            label: file.get_basename() || "Unknown file",
            halign: Gtk3.Align.START,
            ellipsize: 3
          });
          nameLabel.add_css_class("heading");
          const sizeLabel = new Gtk3.Label({
            label: this.getFileSize(file),
            halign: Gtk3.Align.START
          });
          sizeLabel.add_css_class("dim-label");
          sizeLabel.add_css_class("caption");
          infoBox.append(nameLabel);
          infoBox.append(sizeLabel);
          const removeButton = new Gtk3.Button({
            icon_name: "window-close-symbolic",
            tooltip_text: "Remove file",
            valign: Gtk3.Align.CENTER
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
      updateFileInfo() {
        const count = this.selectedFiles.length;
        let totalSize = 0;
        for (const file of this.selectedFiles) {
          try {
            const info = file.query_info(
              "standard::size",
              Gio4.FileQueryInfoFlags.NONE,
              null
            );
            totalSize += info.get_size();
          } catch {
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
      async sendFiles() {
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
            (progress) => {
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
          const message = error instanceof Error ? error.message : String(error);
          this.showStatus(
            `Transfer failed: ${message}`,
            true
          );
        } finally {
          if (this.sendButton) {
            this.sendButton.set_label("Send Files");
            this.sendButton.set_sensitive(
              this.selectedFiles.length > 0 && this.pairManager.getDevice() !== null
            );
          }
          if (this.progressBar && this.selectedFiles.length === 0) {
            this.progressBar.set_visible(false);
            this.progressBar.set_fraction(0);
          }
        }
      }
      // --------------------------------------------------
      // FILE ICON
      // --------------------------------------------------
      getFileIcon(file) {
        try {
          const info = file.query_info(
            "standard::content-type",
            Gio4.FileQueryInfoFlags.NONE,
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
            if (mimeType.includes("zip") || mimeType.includes("compress")) {
              return "package-x-generic-symbolic";
            }
            if (mimeType.includes("executable")) {
              return "application-x-executable-symbolic";
            }
          }
        } catch {
        }
        return "document-symbolic";
      }
      // --------------------------------------------------
      // FILE SIZE
      // --------------------------------------------------
      getFileSize(file) {
        try {
          const info = file.query_info(
            "standard::size",
            Gio4.FileQueryInfoFlags.NONE,
            null
          );
          return this.formatSize(info.get_size());
        } catch {
          return "Unknown size";
        }
      }
      formatSize(size) {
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
      showStatus(message, isError = false) {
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
      updateTransferProgress(progress) {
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
          `Sending ${progress.fileName} \xB7 File ${progress.fileIndex}/${progress.fileCount} \xB7 ${sent} / ${total} \xB7 ${speed}`,
          false
        );
      }
      // --------------------------------------------------
      // CLEANUP
      // --------------------------------------------------
      cleanup() {
        if (this.tcpClient) {
          this.tcpClient.stopFileServer();
          this.tcpClient = null;
        }
      }
    };
  }
});

// src/Core/PairManager.ts
var PairManager;
var init_PairManager = __esm({
  "src/Core/PairManager.ts"() {
    "use strict";
    PairManager = class {
      constructor(settings) {
        this.settings = settings;
        this.loadDevices();
      }
      settings;
      pairedDevices = [];
      activeDevice = null;
      setActiveDevice(device) {
        this.activeDevice = device;
      }
      getDevice() {
        return this.activeDevice;
      }
      loadDevices() {
        try {
          const data = this.settings.pairedDevices;
          const devices = JSON.parse(data);
          if (!Array.isArray(devices)) {
            throw new Error("Invalid device list");
          }
          this.pairedDevices = devices.filter(
            (device) => typeof device.id === "string" && typeof device.name === "string" && typeof device.ip === "string" && typeof device.os === "string" && typeof device.lastSeen === "number"
          );
          print(`Loaded ${this.pairedDevices.length} paired devices`);
        } catch (error) {
          print(`Failed to load paired devices: ${error}`);
          this.pairedDevices = [];
        }
      }
      saveDevices() {
        this.settings.pairedDevices = JSON.stringify(this.pairedDevices);
      }
      getDevices() {
        return [...this.pairedDevices];
      }
      getDeviceById(id) {
        return this.pairedDevices.find((device) => device.id === id) ?? null;
      }
      isPaired(id) {
        return this.getDeviceById(id) !== null;
      }
      addDevice(device) {
        const existing = this.getDeviceById(device.id);
        if (existing) {
          this.updateDevice(device);
          return;
        }
        this.pairedDevices.push(device);
        this.saveDevices();
        print(`Device paired: ${device.name}`);
      }
      updateDevice(device) {
        const index = this.pairedDevices.findIndex((item) => item.id === device.id);
        if (index === -1) return;
        this.pairedDevices[index] = {
          ...this.pairedDevices[index],
          ...device
        };
        this.saveDevices();
      }
      removeDevice(id) {
        this.pairedDevices = this.pairedDevices.filter(
          (device) => device.id !== id
        );
        this.saveDevices();
      }
      clear() {
        this.pairedDevices = [];
        this.saveDevices();
      }
    };
  }
});

// src/Pages/sms-page.ts
import Gtk4 from "gi://Gtk";
var SmsPage;
var init_sms_page = __esm({
  "src/Pages/sms-page.ts"() {
    "use strict";
    init_adw_12();
    init_TcpClient();
    init_PairManager();
    SmsPage = class {
      pairManager = new PairManager();
      tcpClient = null;
      messages = [];
      page = null;
      listGroup = null;
      loadingSpinner = null;
      refreshButton = null;
      statusLabel = null;
      constructor(pairmanager, tcpClient) {
        try {
          this.pairManager = pairmanager;
          const device = this.pairManager.getDevice();
          console.log("[SMS] pairManager.getDevice() =", device);
          if (device) {
            this.tcpClient = tcpClient;
            if (!this.tcpClient) {
              console.log("sms client");
              this.tcpClient = new TcpClient(device);
            }
          } else {
          }
        } catch (error) {
        }
      }
      createSmsPage() {
        this.page = new adw_1_default2.PreferencesPage();
        this.loadSmsMessages();
        const composeGroup = this.createComposeGroup();
        this.listGroup = new adw_1_default2.PreferencesGroup({
          title: "Recent SMS Conversations"
        });
        this.loadingSpinner = new Gtk4.Spinner({
          halign: Gtk4.Align.CENTER,
          valign: Gtk4.Align.CENTER,
          margin_top: 24,
          margin_bottom: 24
        });
        this.statusLabel = new Gtk4.Label({
          label: "Loading messages...",
          halign: Gtk4.Align.CENTER,
          margin_top: 12,
          margin_bottom: 12,
          visible: false
        });
        const listBox = new Gtk4.Box({
          orientation: Gtk4.Orientation.VERTICAL,
          spacing: 8
        });
        const refreshBox = new Gtk4.Box({
          halign: Gtk4.Align.END,
          margin_top: 8,
          margin_end: 16,
          margin_bottom: 8
        });
        this.refreshButton = new Gtk4.Button({
          label: "Refresh",
          icon_name: "view-refresh-symbolic",
          css_classes: ["flat", "pill"]
        });
        this.refreshButton.connect("clicked", () => {
          this.loadSmsMessages();
        });
        refreshBox.append(this.refreshButton);
        listBox.append(refreshBox);
        listBox.append(this.loadingSpinner);
        listBox.append(this.statusLabel);
        listBox.append(this.listGroup);
        this.page.add(composeGroup);
        const listPage = new adw_1_default2.PreferencesGroup({
          title: "Recent SMS Conversations"
        });
        listPage.add(listBox);
        this.page.add(listPage);
        const wrapper = new Gtk4.Box({
          orientation: Gtk4.Orientation.VERTICAL,
          spacing: 8,
          margin_bottom: 16
        });
        wrapper.append(this.page);
        return wrapper;
      }
      createComposeGroup() {
        const composeGroup = new adw_1_default2.PreferencesGroup({
          title: "Compose Message"
        });
        const recipientRow = new adw_1_default2.EntryRow({
          title: "Recipient",
          text: "Enter phone number"
        });
        const messageRow = new adw_1_default2.EntryRow({
          title: "Message",
          text: "Type your message here..."
        });
        const sendButton = new Gtk4.Button({
          label: "Send SMS",
          icon_name: "mail-send-symbolic",
          css_classes: ["suggested-action", "pill"],
          halign: Gtk4.Align.END,
          margin_top: 8,
          margin_bottom: 8
        });
        sendButton.connect("clicked", () => {
          const recipient = recipientRow.text;
          const message = messageRow.text;
          if (!recipient || !message) {
            this.showToast("Please enter both recipient and message");
            return;
          }
          if (!this.tcpClient || !this.pairManager.getDevice()) {
            this.showToast("No device connected. Please pair first.");
            return;
          }
          this.sendSms(recipient, message);
        });
        const clearButton = new Gtk4.Button({
          label: "Clear",
          icon_name: "edit-clear-symbolic",
          css_classes: ["flat", "pill"],
          halign: Gtk4.Align.END,
          margin_top: 8,
          margin_bottom: 8
        });
        clearButton.connect("clicked", () => {
          recipientRow.text = "";
          messageRow.text = "";
        });
        const buttonBox = new Gtk4.Box({
          halign: Gtk4.Align.END,
          spacing: 8
        });
        buttonBox.append(clearButton);
        buttonBox.append(sendButton);
        composeGroup.add(recipientRow);
        composeGroup.add(messageRow);
        const row = new adw_1_default2.ActionRow();
        row.add_suffix(buttonBox);
        composeGroup.add(row);
        return composeGroup;
      }
      async loadSmsMessages() {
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
              new adw_1_default2.ActionRow({
                title: "\u26A0\uFE0F Failed to load messages",
                subtitle: message
              })
            );
          }
        } finally {
          this.showLoading(false);
        }
      }
      populateMessageList(messages) {
        if (!this.listGroup) return;
        this.clearMessageList();
        if (messages.length === 0) {
          const emptyRow = new adw_1_default2.ActionRow({
            title: "No SMS messages found",
            subtitle: "Try refreshing or check your connection"
          });
          this.listGroup.add(emptyRow);
          return;
        }
        const sortedMessages = [...messages].sort((a, b) => b.date - a.date);
        sortedMessages.forEach((sms) => {
          const row = this.createSmsRow(sms);
          this.listGroup.add(row);
        });
      }
      createSmsRow(sms) {
        const row = new adw_1_default2.ActionRow({
          title: sms.address,
          subtitle: sms.body,
          css_classes: ["card"]
        });
        const isIncoming = sms.type === 1;
        const iconName = isIncoming ? "avatar-default-symbolic" : "mail-send-symbolic";
        row.add_prefix(
          new Gtk4.Image({
            icon_name: iconName,
            pixel_size: 32
          })
        );
        const date = new Date(sms.date);
        const timeStr = date.toLocaleString();
        const timeLabel = new Gtk4.Label({
          label: timeStr,
          css_classes: ["dim-label"],
          halign: Gtk4.Align.END
        });
        row.add_suffix(timeLabel);
        if (!sms.read) {
          const dot = new Gtk4.Label({
            label: "\u25CF",
            css_classes: ["accent"],
            halign: Gtk4.Align.END
          });
          row.add_suffix(dot);
        }
        row.connect("activated", () => {
          this.showMessageDetails(sms);
        });
        return row;
      }
      async sendSms(recipient, message) {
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
          setTimeout(() => {
            this.loadSmsMessages();
          }, 1500);
        } catch (error) {
          console.error("Failed to send SMS:", error);
          const message2 = error instanceof Error ? error.message : String(error);
          this.showToast(`Failed to send: ${message2}`);
        }
      }
      showMessageDetails(sms) {
        const dialog = new Gtk4.Dialog({
          title: "Message Details",
          modal: true,
          resizable: false,
          default_width: 400
        });
        const content = new Gtk4.Box({
          orientation: Gtk4.Orientation.VERTICAL,
          spacing: 12,
          margin_top: 16,
          margin_bottom: 16,
          margin_start: 16,
          margin_end: 16
        });
        const fromBox = new Gtk4.Box({
          spacing: 8
        });
        fromBox.append(
          new Gtk4.Label({
            label: sms.type === 1 ? "From:" : "To:",
            css_classes: ["dim-label"]
          })
        );
        fromBox.append(
          new Gtk4.Label({
            label: sms.address,
            css_classes: ["accent"]
          })
        );
        content.append(fromBox);
        const dateBox = new Gtk4.Box({
          spacing: 8
        });
        dateBox.append(
          new Gtk4.Label({
            label: "Date:",
            css_classes: ["dim-label"]
          })
        );
        dateBox.append(
          new Gtk4.Label({
            label: new Date(sms.date).toLocaleString()
          })
        );
        content.append(dateBox);
        const statusBox = new Gtk4.Box({
          spacing: 8
        });
        statusBox.append(
          new Gtk4.Label({
            label: "Status:",
            css_classes: ["dim-label"]
          })
        );
        statusBox.append(
          new Gtk4.Label({
            label: sms.read ? "\u2705 Read" : "\u{1F4E9} Unread"
          })
        );
        content.append(statusBox);
        content.append(
          new Gtk4.Separator({
            margin_top: 8,
            margin_bottom: 8
          })
        );
        const messageLabel = new Gtk4.Label({
          label: sms.body,
          wrap: true,
          wrap_mode: Gtk4.WrapMode.WORD,
          max_width_chars: 40,
          halign: Gtk4.Align.START
        });
        content.append(messageLabel);
        dialog.get_content_area().append(content);
        const closeButton = new Gtk4.Button({
          label: "Close",
          css_classes: ["pill"]
        });
        closeButton.connect("clicked", () => dialog.close());
        const buttonBox = new Gtk4.Box({
          halign: Gtk4.Align.END,
          spacing: 8
        });
        buttonBox.append(closeButton);
        content.append(buttonBox);
        dialog.show();
      }
      clearMessageList() {
        if (!this.listGroup) return;
        let child = this.listGroup.get_first_child();
        while (child) {
          const next = child.get_next_sibling();
          this.listGroup.remove(child);
          child = next;
        }
      }
      showLoading(loading) {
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
      showStatus(message, isError = false) {
        if (this.statusLabel) {
          this.statusLabel.label = message;
          this.statusLabel.visible = true;
          if (isError) {
            this.statusLabel.css_classes = ["error", "dim-label"];
          } else {
            this.statusLabel.css_classes = ["dim-label"];
          }
          if (!isError) {
            setTimeout(() => {
              if (this.statusLabel) {
                this.statusLabel.visible = false;
              }
            }, 5e3);
          }
        }
      }
      showToast(message) {
        try {
          const window = this.page?.get_root();
          if (window) {
            const children = window.get_children();
            for (const child of children) {
              if (child instanceof adw_1_default2.ToastOverlay) {
                const toast = new adw_1_default2.Toast({
                  title: message,
                  timeout: 3
                });
                child.add_toast(toast);
                return;
              }
            }
          }
        } catch (e) {
          this.showStatus(message, false);
        }
      }
      // Cleanup method for when page is destroyed
      cleanup() {
        if (this.tcpClient) {
          this.tcpClient.stopFileServer();
          this.tcpClient = null;
        }
      }
    };
  }
});

// src/Pages/receive-page.ts
import Gtk5 from "gi://Gtk?version=4.0";
import GLib5 from "gi://GLib";
import Gio5 from "gi://Gio?version=2.0";
var ReceivePage;
var init_receive_page = __esm({
  "src/Pages/receive-page.ts"() {
    "use strict";
    ReceivePage = class {
      tcpClient;
      mainBox = null;
      listBox = null;
      statusLabel = null;
      progressBar = null;
      unsubscribeProgress = null;
      receivedFiles = [];
      unsubscribeReceived = null;
      unsubscribeError = null;
      constructor(tcpClient) {
        this.tcpClient = tcpClient;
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
      createReceivePage() {
        this.mainBox = new Gtk5.Box({
          orientation: Gtk5.Orientation.VERTICAL,
          spacing: 16,
          margin_top: 24,
          margin_bottom: 24,
          margin_start: 24,
          margin_end: 24
        });
        this.mainBox.append(this.createHeader());
        this.mainBox.append(this.createStatus());
        this.mainBox.append(this.createFileList());
        return this.mainBox;
      }
      createHeader() {
        const box = new Gtk5.Box({
          orientation: Gtk5.Orientation.HORIZONTAL,
          spacing: 12,
          halign: Gtk5.Align.CENTER
        });
        const icon = new Gtk5.Image({
          icon_name: "folder-download-symbolic",
          pixel_size: 48
        });
        const titleBox = new Gtk5.Box({
          orientation: Gtk5.Orientation.VERTICAL,
          spacing: 4
        });
        const title = new Gtk5.Label({
          label: "Received Files",
          halign: Gtk5.Align.START
        });
        title.add_css_class("title-1");
        const subtitle = new Gtk5.Label({
          label: "Files received from connected devices",
          halign: Gtk5.Align.START
        });
        subtitle.add_css_class("dim-label");
        titleBox.append(title);
        titleBox.append(subtitle);
        box.append(icon);
        box.append(titleBox);
        return box;
      }
      updateTransferProgress(progress) {
        if (!this.progressBar) return;
        const percent = Math.min(100, Math.max(0, progress.percent));
        this.progressBar.set_visible(true);
        this.progressBar.set_fraction(percent / 100);
        this.progressBar.set_text(`${percent.toFixed(1)}%`);
        const received = GLib5.format_size(progress.fileSent);
        const total = GLib5.format_size(progress.fileSize);
        const speed = GLib5.format_size(Math.round(progress.speed)) + "/s";
        this.showStatus(
          `Receiving ${progress.fileName} \xB7 File ${progress.fileIndex}/${progress.fileCount} \xB7 ${received} / ${total} \xB7 ${speed}`,
          false
        );
      }
      createStatus() {
        const box = new Gtk5.Box({
          orientation: Gtk5.Orientation.VERTICAL,
          spacing: 8,
          hexpand: true
        });
        this.statusLabel = new Gtk5.Label({
          label: "",
          halign: Gtk5.Align.START,
          visible: false
        });
        this.statusLabel.add_css_class("dim-label");
        this.progressBar = new Gtk5.ProgressBar({
          show_text: true,
          hexpand: true,
          visible: false
        });
        box.append(this.statusLabel);
        box.append(this.progressBar);
        return box;
      }
      createFileList() {
        this.listBox = new Gtk5.ListBox({
          selection_mode: Gtk5.SelectionMode.NONE
        });
        this.listBox.add_css_class("boxed-list");
        this.showEmptyState();
        return this.listBox;
      }
      // ============================================================
      // FILE RECEIVED EVENT
      // ============================================================
      addReceivedFile(file) {
        this.receivedFiles.unshift(file);
        this.updateFileList();
        this.progressBar?.set_visible(false);
        this.showStatus(`Received ${file.name}`, false);
      }
      updateFileList() {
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
      showEmptyState() {
        if (!this.listBox) {
          return;
        }
        const row = new Gtk5.ListBoxRow();
        const label = new Gtk5.Label({
          label: "No files received yet",
          margin_top: 24,
          margin_bottom: 24
        });
        label.add_css_class("dim-label");
        row.set_child(label);
        this.listBox.append(row);
      }
      createFileRow(file) {
        const row = new Gtk5.ListBoxRow();
        const box = new Gtk5.Box({
          orientation: Gtk5.Orientation.HORIZONTAL,
          spacing: 12,
          margin_top: 10,
          margin_bottom: 10,
          margin_start: 12,
          margin_end: 12
        });
        const icon = new Gtk5.Image({
          icon_name: this.getFileIcon(file.mime),
          pixel_size: 28
        });
        const info = new Gtk5.Box({
          orientation: Gtk5.Orientation.VERTICAL,
          spacing: 3,
          hexpand: true
        });
        const name = new Gtk5.Label({
          label: file.name,
          xalign: 0
        });
        name.add_css_class("file-name");
        const details = new Gtk5.Label({
          label: `${GLib5.format_size(file.size)} \u2022 ${file.mime}`,
          xalign: 0
        });
        details.add_css_class("dim-label");
        details.add_css_class("caption");
        info.append(name);
        info.append(details);
        const openButton = new Gtk5.Button({
          label: "Open",
          icon_name: "document-open-symbolic"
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
      openFile(path) {
        try {
          const file = Gio5.File.new_for_path(path);
          const uri = file.get_uri();
          Gio5.AppInfo.launch_default_for_uri(uri, null);
        } catch (error) {
          console.error("Failed to open file:", error);
          this.showStatus("Could not open file", true);
        }
      }
      getFileIcon(mime) {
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
      showStatus(message, error) {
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
      cleanup() {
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
    };
  }
});

// src/Pages/music-page.ts
import Gtk6 from "gi://Gtk";
import Gio6 from "gi://Gio";
import Gst from "gi://Gst?version=1.0";
var MusicPage;
var init_music_page = __esm({
  "src/Pages/music-page.ts"() {
    "use strict";
    init_adw_12();
    init_glib_2();
    MusicPage = class {
      tcpClient;
      page;
      musicGroup;
      songs = [];
      songRows = [];
      currentIndex = -1;
      player = null;
      timerId = 0;
      titleLabel;
      statusLabel;
      progressLabel;
      progressScale;
      volumeScale;
      coverPicture;
      songListGroup;
      playButton;
      stopButton;
      loadbutton;
      searchEntry;
      loadingSpinner;
      loaded = false;
      loading = false;
      updatingProgress = false;
      playing = false;
      constructor(tcpClient) {
        this.tcpClient = tcpClient;
        try {
          Gst.init(null);
          this.player = Gst.ElementFactory.make(
            "playbin",
            "sendme-music-player"
          );
          if (!this.player) {
            throw new Error("Could not create GStreamer playbin");
          }
          this.player.set_property("volume", 0.8);
        } catch (error) {
          console.error("GStreamer initialization failed:", error);
        }
      }
      // ---------------- PAGE ----------------
      createMusicPage() {
        this.page = new adw_1_default2.PreferencesPage({
          title: "Music"
        });
        this.musicGroup = new adw_1_default2.PreferencesGroup({
          title: "Music Player",
          description: "Control music playback from your Android device"
        });
        this.songListGroup = new adw_1_default2.PreferencesGroup({
          title: "Music Library",
          description: "Search and play music from your phone"
        });
        this.page.add(this.musicGroup);
        this.page.add(this.songListGroup);
        this.createPlayerControls();
        this.statusLabel.set_text("Open Music to load songs");
        return this.page;
      }
      // ---------------- PLAYER UI ----------------
      createPlayerControls() {
        const playerBox = new Gtk6.Box({
          orientation: Gtk6.Orientation.VERTICAL,
          spacing: 12,
          margin_top: 12,
          margin_bottom: 18,
          margin_start: 12,
          margin_end: 12
        });
        this.searchEntry = new Gtk6.SearchEntry({
          placeholder_text: "Search songs, artists or albums...",
          hexpand: true,
          margin_start: 12,
          margin_end: 12,
          margin_top: 8,
          margin_bottom: 8
        });
        this.songListGroup.add(this.searchEntry);
        this.searchEntry.connect("search-changed", () => {
          if (this.loaded) {
            this.renderSongs();
          }
        });
        const header = new Gtk6.Box({
          orientation: Gtk6.Orientation.HORIZONTAL,
          spacing: 12
        });
        this.coverPicture = new Gtk6.Picture({
          width_request: 72,
          height_request: 72,
          can_shrink: true
        });
        this.titleLabel = new Gtk6.Label({
          label: "Nothing playing",
          xalign: 0,
          hexpand: true,
          wrap: true
        });
        header.append(this.coverPicture);
        header.append(this.titleLabel);
        this.progressScale = Gtk6.Scale.new_with_range(
          Gtk6.Orientation.HORIZONTAL,
          0,
          100,
          1
        );
        this.progressScale.set_draw_value(false);
        this.progressScale.set_hexpand(true);
        this.progressScale.connect("value-changed", () => {
          if (this.updatingProgress || !this.player) {
            return;
          }
          if (this.currentIndex < 0) {
            return;
          }
          const seconds = this.progressScale.get_value();
          this.player.seek_simple(
            Gst.Format.TIME,
            Gst.SeekFlags.FLUSH | Gst.SeekFlags.KEY_UNIT,
            seconds * Gst.SECOND
          );
        });
        this.progressLabel = new Gtk6.Label({
          label: "00:00 / 00:00",
          xalign: 0
        });
        const progressBox = new Gtk6.Box({
          orientation: Gtk6.Orientation.VERTICAL,
          spacing: 4
        });
        progressBox.append(this.progressScale);
        progressBox.append(this.progressLabel);
        const controls = new Gtk6.Box({
          orientation: Gtk6.Orientation.HORIZONTAL,
          spacing: 12,
          halign: Gtk6.Align.CENTER
        });
        const previousButton = new Gtk6.Button({
          icon_name: "media-skip-backward-symbolic",
          tooltip_text: "Previous"
        });
        this.playButton = new Gtk6.Button({
          icon_name: "media-playback-start-symbolic",
          tooltip_text: "Play",
          css_classes: ["suggested-action"]
        });
        this.loadbutton = new Gtk6.Button({
          icon_name: "xsi-emblem-music-symbolic",
          tooltip_text: "Load"
        });
        this.stopButton = new Gtk6.Button({
          icon_name: "media-playback-stop-symbolic",
          tooltip_text: "Stop"
        });
        const nextButton = new Gtk6.Button({
          icon_name: "media-skip-forward-symbolic",
          tooltip_text: "Next"
        });
        previousButton.connect("clicked", () => {
          if (this.currentIndex > 0) {
            void this.playSong(this.currentIndex - 1);
          }
        });
        this.playButton.connect("clicked", () => {
          this.togglePlayback();
        });
        this.loadbutton.connect("clicked", () => {
          this.loadIfNeeded();
        });
        this.stopButton.connect("clicked", () => {
          this.stopPlayback();
        });
        nextButton.connect("clicked", () => {
          if (this.currentIndex + 1 < this.songs.length) {
            void this.playSong(this.currentIndex + 1);
          }
        });
        controls.append(previousButton);
        controls.append(this.playButton);
        controls.append(this.stopButton);
        controls.append(this.loadbutton);
        controls.append(nextButton);
        this.volumeScale = Gtk6.Scale.new_with_range(
          Gtk6.Orientation.HORIZONTAL,
          0,
          1,
          0.05
        );
        this.volumeScale.set_value(0.8);
        this.volumeScale.set_draw_value(false);
        this.volumeScale.set_hexpand(true);
        this.volumeScale.connect("value-changed", () => {
          this.player?.set_property(
            "volume",
            this.volumeScale.get_value()
          );
        });
        const volumeBox = new Gtk6.Box({
          orientation: Gtk6.Orientation.HORIZONTAL,
          spacing: 8
        });
        volumeBox.append(
          new Gtk6.Image({
            icon_name: "audio-volume-high-symbolic"
          })
        );
        volumeBox.append(this.volumeScale);
        this.statusLabel = new Gtk6.Label({
          label: "Loading music...",
          xalign: 0,
          hexpand: true,
          wrap: true
        });
        this.loadingSpinner = new Gtk6.Spinner({
          width_request: 20,
          height_request: 20
        });
        const statusBox = new Gtk6.Box({
          orientation: Gtk6.Orientation.HORIZONTAL,
          spacing: 8
        });
        statusBox.append(this.loadingSpinner);
        statusBox.append(this.statusLabel);
        playerBox.append(header);
        playerBox.append(progressBox);
        playerBox.append(controls);
        playerBox.append(volumeBox);
        playerBox.append(statusBox);
        this.musicGroup.add(playerBox);
        this.startPlayerTimer();
      }
      // ---------------- LAZY LOADING ----------------
      async loadIfNeeded(force = false) {
        print("[Music] loadIfNeeded() called");
        if (this.loading) {
          print("[Music] Already loading");
          return;
        }
        if (this.loaded && !force) {
          print("[Music] Already loaded");
          return;
        }
        this.loading = true;
        this.loadingSpinner.start();
        this.statusLabel.set_text("Loading music library...");
        try {
          print("[Music] Requesting GET_MUSIC...");
          const songs = await this.tcpClient.getMusicList();
          print(`[Music] Received ${songs.length} songs`);
          this.songs = songs;
          this.loaded = true;
          this.renderSongs();
          this.statusLabel.set_text(`${songs.length} songs available`);
        } catch (error) {
          console.error("[Music] Loading failed:", error);
          this.statusLabel.set_text(`Could not load music: ${String(error)}`);
        } finally {
          this.loading = false;
          this.loadingSpinner.stop();
          print("[Music] Loading finished");
        }
        if (this.loading) {
          return;
        }
        if (this.loaded && !force) {
          return;
        }
        this.loading = true;
        this.loadingSpinner.start();
        this.statusLabel.set_text("Loading music library...");
        try {
          this.songs = await this.tcpClient.getMusicList();
          this.loaded = true;
          this.renderSongs();
          this.statusLabel.set_text(
            `${this.songs.length} songs available`
          );
        } catch (error) {
          console.error("Music loading failed:", error);
          this.statusLabel.set_text(
            `Could not load music: ${String(error)}`
          );
        } finally {
          this.loading = false;
          this.loadingSpinner.stop();
        }
      }
      // ---------------- MUSIC LIST ----------------
      renderSongs() {
        for (const row of this.songRows) {
          this.songListGroup.remove(row);
        }
        this.songRows = [];
        const query = this.searchEntry.get_text().trim().toLowerCase();
        const filteredSongs = this.songs.map((song, index) => ({ song, index })).filter(({ song }) => {
          const searchableText = [
            song.title,
            song.artist,
            song.album
          ].join(" ").toLowerCase();
          return searchableText.includes(query);
        });
        if (filteredSongs.length === 0) {
          const row = new adw_1_default2.ActionRow({
            title: query ? "No matching songs" : "No music found",
            subtitle: query ? "Try another search" : "Check the music library on your Android device"
          });
          this.songListGroup.add(row);
          this.songRows.push(row);
          return;
        }
        for (const item of filteredSongs) {
          const song = item.song;
          const index = item.index;
          const row = new adw_1_default2.ActionRow({
            title: song.title || "Unknown title",
            subtitle: `${song.artist || "Unknown artist"} \u2022 ${this.formatDuration(song.duration)} \u2022 ${this.formatSize(song.size)}`
          });
          const phoneButton = new Gtk6.Button({
            icon_name: "phone-symbolic",
            tooltip_text: "Play on phone",
            valign: Gtk6.Align.CENTER,
            css_classes: ["flat"]
          });
          phoneButton.connect("clicked", () => {
            void this.playOnPhone(song);
          });
          const linuxButton = new Gtk6.Button({
            icon_name: "media-playback-start-symbolic",
            tooltip_text: "Play on Linux",
            valign: Gtk6.Align.CENTER,
            css_classes: ["flat"]
          });
          linuxButton.connect("clicked", () => {
            void this.playSong(index);
          });
          row.add_suffix(phoneButton);
          row.add_suffix(linuxButton);
          this.songListGroup.add(row);
          this.songRows.push(row);
        }
      }
      // ---------------- PHONE PLAYBACK ----------------
      async playOnPhone(song) {
        try {
          await this.tcpClient.playMusicOnPhone(song.id);
          this.statusLabel.set_text(
            `Playback requested on phone: ${song.title}`
          );
        } catch (error) {
          console.error("Phone playback failed:", error);
          this.statusLabel.set_text(
            `Phone playback failed: ${String(error)}`
          );
        }
      }
      // ---------------- LINUX PLAYBACK ----------------
      async playSong(index) {
        if (!this.player) {
          this.statusLabel.set_text("GStreamer is unavailable");
          return;
        }
        if (index < 0 || index >= this.songs.length) {
          return;
        }
        const song = this.songs[index];
        this.statusLabel.set_text(
          `Downloading ${song.title}...`
        );
        try {
          const file = await this.tcpClient.downloadMusic(song.id);
          const uri = Gio6.File.new_for_path(file.path).get_uri();
          this.player.set_state(Gst.State.NULL);
          this.player.set_property("uri", uri);
          const result = this.player.set_state(Gst.State.PLAYING);
          if (result === Gst.StateChangeReturn.FAILURE) {
            throw new Error("GStreamer could not start playback");
          }
          this.currentIndex = index;
          this.playing = true;
          this.playButton.set_icon_name(
            "media-playback-pause-symbolic"
          );
          this.titleLabel.set_text(
            `${song.title}
${song.artist || "Unknown artist"}`
          );
          this.statusLabel.set_text("Playing on Linux");
          this.progressScale.set_value(0);
          this.progressLabel.set_text("00:00 / 00:00");
          if (song.albumId > 0) {
            void this.loadCover(song.albumId);
          }
        } catch (error) {
          console.error("Playback error:", error);
          this.statusLabel.set_text(
            `Playback failed: ${String(error)}`
          );
        }
      }
      async loadCover(albumId) {
        try {
          const cover = await this.tcpClient.downloadMusicCover(albumId);
          this.coverPicture.set_filename(cover.path);
        } catch (error) {
          console.warn("Album artwork unavailable:", error);
        }
      }
      togglePlayback() {
        if (!this.player || this.currentIndex < 0) {
          return;
        }
        if (this.playing) {
          this.player.set_state(Gst.State.PAUSED);
          this.playing = false;
          this.playButton.set_icon_name(
            "media-playback-start-symbolic"
          );
        } else {
          this.player.set_state(Gst.State.PLAYING);
          this.playing = true;
          this.playButton.set_icon_name(
            "media-playback-pause-symbolic"
          );
        }
      }
      stopPlayback() {
        if (!this.player) {
          return;
        }
        this.player.set_state(Gst.State.NULL);
        this.playing = false;
        this.currentIndex = -1;
        this.playButton.set_icon_name(
          "media-playback-start-symbolic"
        );
        this.titleLabel.set_text("Nothing playing");
        this.progressScale.set_value(0);
        this.progressLabel.set_text("00:00 / 00:00");
        this.statusLabel.set_text("Playback stopped");
      }
      // ---------------- GSTREAMER TIMER ----------------
      startPlayerTimer() {
        this.timerId = glib_2_default.timeout_add(
          glib_2_default.PRIORITY_DEFAULT,
          500,
          () => {
            this.updateProgress();
            this.checkPlayerMessages();
            return glib_2_default.SOURCE_CONTINUE;
          }
        );
      }
      updateProgress() {
        if (!this.player || this.currentIndex < 0) {
          return;
        }
        const [positionOk, position] = this.player.query_position(Gst.Format.TIME);
        const [durationOk, duration] = this.player.query_duration(Gst.Format.TIME);
        if (!positionOk || !durationOk) {
          return;
        }
        const positionSeconds = position / Gst.SECOND;
        const durationSeconds = duration / Gst.SECOND;
        this.updatingProgress = true;
        this.progressScale.set_range(
          0,
          Math.max(durationSeconds, 1)
        );
        this.progressScale.set_value(positionSeconds);
        this.progressLabel.set_text(
          `${this.formatDuration(positionSeconds * 1e3)} / ${this.formatDuration(durationSeconds * 1e3)}`
        );
        this.updatingProgress = false;
      }
      checkPlayerMessages() {
        if (!this.player) {
          return;
        }
        const bus = this.player.get_bus();
        if (!bus) {
          return;
        }
        const message = bus.pop_filtered(
          Gst.MessageType.ERROR | Gst.MessageType.EOS
        );
        if (!message) {
          return;
        }
        if (message.type === Gst.MessageType.EOS) {
          this.playing = false;
          this.playButton.set_icon_name(
            "media-playback-start-symbolic"
          );
          if (this.currentIndex + 1 < this.songs.length) {
            void this.playSong(this.currentIndex + 1);
          } else {
            this.statusLabel.set_text("Playlist finished");
          }
        } else if (message.type === Gst.MessageType.ERROR) {
          const [error] = message.parse_error();
          console.error("GStreamer error:", error);
          this.statusLabel.set_text(
            `Playback error: ${error.message}`
          );
          this.playing = false;
          this.playButton.set_icon_name(
            "media-playback-start-symbolic"
          );
        }
      }
      // ---------------- HELPERS ----------------
      formatDuration(milliseconds) {
        const totalSeconds = Math.floor(milliseconds / 1e3);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      }
      formatSize(bytes) {
        if (bytes < 1024 * 1024) {
          return `${(bytes / 1024).toFixed(1)} KB`;
        }
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      }
      // ---------------- CLEANUP ----------------
      cleanup() {
        if (this.timerId !== 0) {
          glib_2_default.source_remove(this.timerId);
          this.timerId = 0;
        }
        this.player?.set_state(Gst.State.NULL);
        this.player = null;
      }
    };
  }
});

// src/Pages/settings-page.ts
import Gtk7 from "gi://Gtk?version=4.0";
import GObject2 from "gi://GObject";
var SettingsPage;
var init_settings_page = __esm({
  "src/Pages/settings-page.ts"() {
    "use strict";
    init_adw_12();
    SettingsPage = class {
      createSettingsPage(parentWindow) {
        const page = new adw_1_default2.PreferencesPage();
        const generalGroup = new adw_1_default2.PreferencesGroup({
          title: "General Settings"
        });
        const deviceName = new adw_1_default2.EntryRow({
          title: "Device name",
          text: "Ubuntu Desktop"
        });
        const autoAccept = new adw_1_default2.SwitchRow({
          title: "Auto accept",
          subtitle: "Save incoming files without confirmation"
        });
        const receiveFromOptions = Gtk7.StringList.new([
          "Everyone",
          "Contacts Only",
          "Nobody"
        ]);
        const receiveFrom = new adw_1_default2.ComboRow({
          title: "Receive From",
          subtitle: "Who can discover and send files to this device",
          model: receiveFromOptions,
          selected: 0
        });
        const pairDevices = new adw_1_default2.ActionRow({
          title: "Pair Device",
          subtitle: "Show and manage paired devices list",
          activatable: true
        });
        const arrow = new Gtk7.Image({
          icon_name: "go-next-symbolic",
          valign: Gtk7.Align.CENTER
        });
        pairDevices.add_suffix(arrow);
        pairDevices.connect("activated", () => {
          this.showPairDevicesDialog(parentWindow);
        });
        generalGroup.add(deviceName);
        generalGroup.add(receiveFrom);
        generalGroup.add(autoAccept);
        generalGroup.add(pairDevices);
        const fileGroup = new adw_1_default2.PreferencesGroup({
          title: "Files & Storage"
        });
        const saveLocation = new adw_1_default2.EntryRow({
          title: "Save Location",
          text: "~/Downloads/SendMe"
        });
        const maxFileSize = new adw_1_default2.EntryRow({
          title: "Max File Size Accept(MB)",
          text: "500"
        });
        fileGroup.add(saveLocation);
        fileGroup.add(maxFileSize);
        const notificationGroup = new adw_1_default2.PreferencesGroup({
          title: "Notifications & Sounds"
        });
        const enableNotifications = new adw_1_default2.SwitchRow({
          title: "Enable Notifications",
          active: true
        });
        const soundOnReceive = new adw_1_default2.SwitchRow({
          title: "Play sound on receiving file",
          active: true
        });
        const soundOnComplete = new adw_1_default2.SwitchRow({
          title: "Play sound on transfer complete",
          active: true
        });
        enableNotifications.bind_property(
          "active",
          soundOnReceive,
          "sensitive",
          GObject2.BindingFlags.DEFAULT
        );
        enableNotifications.bind_property(
          "active",
          soundOnComplete,
          "sensitive",
          GObject2.BindingFlags.DEFAULT
        );
        notificationGroup.add(enableNotifications);
        notificationGroup.add(soundOnReceive);
        notificationGroup.add(soundOnComplete);
        page.add(generalGroup);
        page.add(fileGroup);
        page.add(notificationGroup);
        return page;
      }
      showPairDevicesDialog(parentWindow) {
        const dialog = new Gtk7.Dialog({
          title: "Paired Devices",
          transient_for: parentWindow,
          modal: true,
          default_width: 400,
          default_height: 350,
          use_header_bar: 1
          // استفاده از HeaderBar استاندارد GNOME
        });
        const contentArea = dialog.get_content_area();
        contentArea.margin_top = 12;
        contentArea.margin_bottom = 12;
        contentArea.margin_start = 12;
        contentArea.margin_end = 12;
        contentArea.spacing = 10;
        const label = new Gtk7.Label({
          label: "Manage your paired devices below:",
          halign: Gtk7.Align.START,
          css_classes: ["dim-label"]
        });
        contentArea.append(label);
        const scrolledWindow = new Gtk7.ScrolledWindow({
          hscrollbar_policy: Gtk7.PolicyType.NEVER,
          vscrollbar_policy: Gtk7.PolicyType.AUTOMATIC,
          min_content_height: 200,
          vexpand: true
        });
        const listBox = new Gtk7.ListBox({
          selection_mode: Gtk7.SelectionMode.NONE,
          css_classes: ["boxed-list"]
        });
        const mockDevices = [
          { name: "Samsung A53 (Erfan)", type: "phone", status: "Connected" },
          { name: "Linux Laptop", type: "computer", status: "Offline" }
        ];
        mockDevices.forEach((device) => {
          const row = new adw_1_default2.ActionRow({
            title: device.name,
            subtitle: device.status
          });
          const icon = new Gtk7.Image({
            icon_name: device.type === "phone" ? "phone-symbolic" : "computer-symbolic"
          });
          row.add_prefix(icon);
          const disconnectBtn = new Gtk7.Button({
            icon_name: "user-trash-symbolic",
            valign: Gtk7.Align.CENTER,
            css_classes: ["destructive-action", "flat"]
          });
          disconnectBtn.connect("clicked", () => {
            listBox.remove(row);
          });
          row.add_suffix(disconnectBtn);
          listBox.append(row);
        });
        scrolledWindow.set_child(listBox);
        contentArea.append(scrolledWindow);
        dialog.add_button("Close", Gtk7.ResponseType.CLOSE);
        dialog.connect("response", () => {
          dialog.destroy();
        });
        dialog.present();
      }
    };
  }
});

// src/Core/CameraStreamClient.ts
var CameraStreamClient;
var init_CameraStreamClient = __esm({
  "src/Core/CameraStreamClient.ts"() {
    "use strict";
    init_gio_2();
    CameraStreamClient = class _CameraStreamClient {
      connection = null;
      cancellable = null;
      running = false;
      previewCallback;
      captureCallback;
      static PORT = 45457;
      static MAX_FRAME_SIZE = 15 * 1024 * 1024;
      onPreview(callback) {
        this.previewCallback = callback;
      }
      onCapture(callback) {
        this.captureCallback = callback;
      }
      connect(ip) {
        this.stop();
        this.running = true;
        this.cancellable = new gio_2_default.Cancellable();
        void this.receiveLoop(ip);
      }
      stop() {
        this.running = false;
        this.cancellable?.cancel();
        try {
          this.connection?.close(null);
        } catch {
        }
        this.connection = null;
        this.cancellable = null;
      }
      async receiveLoop(ip) {
        const cancellable = this.cancellable;
        if (!cancellable) return;
        try {
          const client = new gio_2_default.SocketClient();
          const connection = await this.connectToHost(
            client,
            ip,
            _CameraStreamClient.PORT,
            cancellable
          );
          if (!this.running || cancellable.is_cancelled()) {
            connection.close(null);
            return;
          }
          this.connection = connection;
          console.log(`[CameraStream] Connected to ${ip}:${_CameraStreamClient.PORT}`);
          const input = connection.get_input_stream();
          while (this.running && !cancellable.is_cancelled()) {
            const header = await this.readExact(input, 5, cancellable);
            if (header.length !== 5) {
              throw new Error("Invalid camera packet header");
            }
            const view = new DataView(
              header.buffer,
              header.byteOffset,
              header.byteLength
            );
            const type = header[0];
            const size = view.getUint32(1, false);
            if (size <= 0 || size > _CameraStreamClient.MAX_FRAME_SIZE) {
              throw new Error(`Invalid JPEG frame size: ${size}`);
            }
            const jpeg = await this.readExact(input, size, cancellable);
            if (jpeg.length !== size) {
              throw new Error("Incomplete JPEG frame");
            }
            if (type === 1) {
              this.previewCallback?.(jpeg);
            } else if (type === 2) {
              this.captureCallback?.(jpeg);
            } else {
              console.warn(`[CameraStream] Unknown packet type: ${type}`);
            }
          }
        } catch (error) {
          if (this.running && !cancellable.is_cancelled()) {
            console.error("[CameraStream] Connection error:", error);
          }
        } finally {
          this.running = false;
          try {
            this.connection?.close(null);
          } catch {
          }
          this.connection = null;
          if (this.cancellable === cancellable) {
            this.cancellable = null;
          }
          console.log("[CameraStream] Disconnected");
        }
      }
      connectToHost(client, ip, port, cancellable) {
        return new Promise((resolve, reject) => {
          client.connect_to_host_async(
            ip,
            port,
            cancellable,
            (source, result) => {
              try {
                resolve(source.connect_to_host_finish(result));
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
      async readExact(input, size, cancellable) {
        const result = new Uint8Array(size);
        let offset = 0;
        while (offset < size) {
          const chunk = await this.readBytes(
            input,
            size - offset,
            cancellable
          );
          if (chunk.length === 0) {
            throw new Error(`Stream ended (${offset}/${size})`);
          }
          result.set(chunk, offset);
          offset += chunk.length;
        }
        return result;
      }
      readBytes(input, size, cancellable) {
        return new Promise((resolve, reject) => {
          input.read_bytes_async(
            size,
            gio_2_default.PRIORITY_DEFAULT,
            cancellable,
            (source, result) => {
              try {
                const bytes = source.read_bytes_finish(result);
                resolve(new Uint8Array(bytes.toArray()));
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
    };
  }
});

// src/Pages/camera-page.ts
import Gtk8 from "gi://Gtk";
import GLib6 from "gi://GLib";
import Gio7 from "gi://Gio";
import Gdk2 from "gi://Gdk?version=4.0";
var CameraPage;
var init_camera_page = __esm({
  "src/Pages/camera-page.ts"() {
    "use strict";
    init_CameraStreamClient();
    CameraPage = class {
      tcpClient;
      root;
      preview;
      statusLabel;
      takeShotButton;
      switchCameraButton;
      streamClient = new CameraStreamClient();
      previewFrame;
      previewBox;
      cameraStarted = false;
      constructor(tcpClient) {
        this.tcpClient = tcpClient;
        const downloads = GLib6.get_user_special_dir(GLib6.UserDirectory.DIRECTORY_DOWNLOAD) ?? GLib6.get_home_dir();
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
      ensureCameraDirectory() {
        try {
          const dir = Gio7.File.new_for_path(this.root);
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
      createCameraPage() {
        const mainBox = new Gtk8.Box({
          orientation: Gtk8.Orientation.VERTICAL,
          spacing: 16,
          margin_top: 20,
          margin_bottom: 20,
          margin_start: 20,
          margin_end: 20,
          hexpand: true,
          vexpand: true
        });
        const header = new Gtk8.Box({
          orientation: Gtk8.Orientation.HORIZONTAL,
          spacing: 8,
          valign: Gtk8.Align.CENTER
        });
        const title = new Gtk8.Label({
          label: "Camera",
          xalign: 0,
          hexpand: true
        });
        title.add_css_class("title-2");
        this.statusLabel = new Gtk8.Label({
          label: "Disconnected"
        });
        this.statusLabel.add_css_class("dim-label");
        header.append(title);
        header.append(this.statusLabel);
        this.previewFrame = new Gtk8.Frame({
          hexpand: true,
          vexpand: true
        });
        this.previewFrame.add_css_class("card");
        this.previewBox = new Gtk8.Box({
          orientation: Gtk8.Orientation.VERTICAL,
          spacing: 12,
          halign: Gtk8.Align.CENTER,
          valign: Gtk8.Align.CENTER,
          hexpand: true,
          vexpand: true
        });
        this.previewBox.add_css_class("camera-preview");
        const cameraIcon = new Gtk8.Image({
          icon_name: "camera-photo-symbolic",
          pixel_size: 72
        });
        cameraIcon.add_css_class("dim-label");
        const previewText = new Gtk8.Label({
          label: "Camera preview"
        });
        previewText.add_css_class("title-3");
        previewText.add_css_class("dim-label");
        const previewSubtext = new Gtk8.Label({
          label: "Connect to your phone to start streaming",
          wrap: true
        });
        previewSubtext.add_css_class("dim-label");
        this.previewBox.append(cameraIcon);
        this.previewBox.append(previewText);
        this.previewBox.append(previewSubtext);
        this.previewFrame.set_child(this.previewBox);
        this.preview = new Gtk8.Picture({
          content_fit: Gtk8.ContentFit.CONTAIN,
          hexpand: true,
          vexpand: true
        });
        const controls = new Gtk8.Box({
          orientation: Gtk8.Orientation.HORIZONTAL,
          spacing: 12,
          halign: Gtk8.Align.CENTER,
          valign: Gtk8.Align.CENTER
        });
        this.switchCameraButton = new Gtk8.Button({
          label: "Switch Camera"
        });
        this.switchCameraButton.add_css_class("pill");
        const switchIcon = new Gtk8.Image({
          icon_name: "camera-switch-symbolic"
        });
        const switchBox = new Gtk8.Box({
          orientation: Gtk8.Orientation.HORIZONTAL,
          spacing: 8
        });
        switchBox.append(switchIcon);
        switchBox.append(new Gtk8.Label({ label: "Switch Camera" }));
        this.switchCameraButton.set_child(switchBox);
        this.takeShotButton = new Gtk8.Button({
          label: "Take Shot"
        });
        this.takeShotButton.add_css_class("suggested-action");
        this.takeShotButton.add_css_class("pill");
        const shotBox = new Gtk8.Box({
          orientation: Gtk8.Orientation.HORIZONTAL,
          spacing: 8
        });
        shotBox.append(
          new Gtk8.Image({
            icon_name: "camera-photo-symbolic"
          })
        );
        shotBox.append(
          new Gtk8.Label({
            label: "Take Shot"
          })
        );
        this.takeShotButton.set_child(shotBox);
        const saveLocation = new Gtk8.Box({
          orientation: Gtk8.Orientation.HORIZONTAL,
          spacing: 8,
          halign: Gtk8.Align.CENTER
        });
        saveLocation.add_css_class("dim-label");
        saveLocation.append(
          new Gtk8.Image({
            icon_name: "folder-symbolic"
          })
        );
        saveLocation.append(
          new Gtk8.Label({
            label: this.root,
            selectable: true,
            ellipsize: 3
          })
        );
        this.switchCameraButton.connect("clicked", () => {
          void this.switchCamera();
        });
        this.takeShotButton.connect("clicked", () => {
          void this.takeShot();
        });
        controls.append(this.switchCameraButton);
        controls.append(this.takeShotButton);
        mainBox.append(header);
        mainBox.append(this.previewFrame);
        mainBox.append(controls);
        mainBox.append(saveLocation);
        GLib6.idle_add(GLib6.PRIORITY_DEFAULT, () => {
          void this.startCamera();
          return GLib6.SOURCE_REMOVE;
        });
        return mainBox;
      }
      // ─────────────────────────────────────────────
      // Preview
      // ─────────────────────────────────────────────
      showPreview(jpeg) {
        if (!this.previewFrame || !this.preview || !this.statusLabel) {
          return;
        }
        try {
          const texture = Gdk2.Texture.new_from_bytes(
            GLib6.Bytes.new(jpeg)
          );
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
      async startCamera() {
        const device = this.tcpClient.getDevice();
        if (!device) {
          this.statusLabel.set_label("Disconnected");
          return;
        }
        try {
          this.statusLabel.set_label("Connecting\u2026");
          await this.streamClient.connect(device.ip);
          const response = await this.tcpClient.sendCommand("CAMERA_START");
          const result = JSON.parse(response);
          if (!result.ok) {
            throw new Error(result.message ?? "Camera start failed");
          }
          this.cameraStarted = true;
          this.statusLabel.set_label("Starting camera\u2026");
          console.log("[Camera] Started");
        } catch (error) {
          this.streamClient.stop();
          this.cameraStarted = false;
          this.statusLabel.set_label("Camera unavailable");
          console.error("[Camera] Start failed:", error);
        }
      }
      // ─────────────────────────────────────────────
      // Switch Camera
      // ─────────────────────────────────────────────
      async switchCamera() {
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
      async takeShot() {
        if (!this.cameraStarted) {
          return;
        }
        try {
          this.statusLabel.set_label("Capturing\u2026");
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
      saveCapture(jpeg) {
        try {
          const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
          const path = GLib6.build_filenamev([
            this.root,
            `IMG_${timestamp}.jpg`
          ]);
          GLib6.file_set_contents(path, jpeg);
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
      async stopCamera() {
        this.streamClient.stop();
        if (this.cameraStarted) {
          try {
            await this.tcpClient.sendCommand("CAMERA_STOP");
          } catch (error) {
            console.error("[Camera] Stop failed:", error);
          }
        }
        this.cameraStarted = false;
        this.preview.set_paintable(null);
        this.statusLabel.set_label("Disconnected");
        if (this.previewFrame && this.previewBox) {
          this.previewFrame.set_child(this.previewBox);
        }
      }
    };
  }
});

// src/Services/AppConfig.ts
var AppConfig;
var init_AppConfig = __esm({
  "src/Services/AppConfig.ts"() {
    "use strict";
    AppConfig = class {
      static AppKey = "0FfdIv9D8R7lHRdHWP2QOFs3a4OFzuLsCbpjx8npAYU=";
      static AppName = "SendMe";
    };
  }
});

// src/apis/auth-service.ts
var AuthService;
var init_auth_service = __esm({
  "src/apis/auth-service.ts"() {
    "use strict";
    init_AppConfig();
    AuthService = class {
      constructor(api, settings) {
        this.api = api;
        this.settings = settings;
      }
      api;
      settings;
      async login(username, password, remember = true) {
        try {
          const response = await this.api.post("loginUserapp", {
            email: username,
            password,
            appKey: AppConfig.AppKey,
            appName: AppConfig.AppName
          });
          const data = response.data;
          if (!data?.access_token) {
            return false;
          }
          this.settings.accessToken = data.access_token;
          this.settings.username = data.user.username ?? username;
          this.settings.rememberLogin = remember;
          this.settings.loginUser = true;
          return true;
        } catch (error) {
          console.error("Login failed:", error);
          return false;
        }
      }
      logout() {
        this.settings.clearSession();
      }
      isLoggedIn() {
        return this.settings.loginUser;
      }
    };
  }
});

// src/Core/settings-store.ts
import Gio8 from "gi://Gio?version=2.0";
var SettingsStore;
var init_settings_store = __esm({
  "src/Core/settings-store.ts"() {
    "use strict";
    SettingsStore = class {
      settings;
      constructor() {
        this.settings = new Gio8.Settings({ schema_id: "com.nearby.sendme.app" });
      }
      get loginUser() {
        return this.settings.get_boolean("login-user");
      }
      set loginUser(value) {
        this.settings.set_boolean("login-user", value);
      }
      get rememberLogin() {
        return this.settings.get_boolean("remember-login");
      }
      set rememberLogin(value) {
        this.settings.set_boolean("remember-login", value);
      }
      get accessToken() {
        return this.settings.get_string("access-token");
      }
      set accessToken(value) {
        this.settings.set_string("access-token", value);
      }
      get refreshToken() {
        return this.settings.get_string("refresh-token");
      }
      set refreshToken(value) {
        this.settings.set_string("refresh-token", value);
      }
      get username() {
        return this.settings.get_string("username");
      }
      set username(value) {
        this.settings.set_string("username", value);
      }
      get deviceName() {
        return this.settings.get_string("device-name");
      }
      set deviceName(value) {
        this.settings.set_string("device-name", value);
      }
      get downloadDir() {
        return this.settings.get_string("download-dir");
      }
      set downloadDir(value) {
        this.settings.set_string("download-dir", value);
      }
      get lastPage() {
        return this.settings.get_string("last-page");
      }
      set lastPage(value) {
        this.settings.set_string("last-page", value);
      }
      isLoginWithOutTokens() {
        return this.username != "";
      }
      isLoggedIn() {
        return this.rememberLogin && this.accessToken.trim().length > 0;
      }
      saveTokens(accessToken, refreshToken) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
      }
      clearSession() {
        this.accessToken = "";
        this.refreshToken = "";
        this.username = "";
        this.rememberLogin = false;
      }
      getAll() {
        return {
          rememberLogin: this.rememberLogin,
          accessToken: this.accessToken,
          refreshToken: this.refreshToken,
          username: this.username,
          deviceName: this.deviceName,
          downloadDir: this.downloadDir,
          lastPage: this.lastPage
        };
      }
      getPairedDevice() {
        if (!this.settings.get_boolean("device-paired")) {
          return null;
        }
        return {
          id: this.settings.get_string("paired-device-id"),
          name: this.settings.get_string("paired-device-name"),
          ip: this.settings.get_string("paired-device-ip"),
          os: "Android",
          lastSeen: Date.now()
        };
      }
      clearPair() {
        this.settings.set_string("paired-device-id", "");
        this.settings.set_string("paired-device-name", "");
        this.settings.set_string("paired-device-ip", "");
        this.settings.set_boolean("device-paired", false);
      }
      get pairedDevices() {
        return this.settings.get_string("paired-devices");
      }
      set pairedDevices(value) {
        this.settings.set_string("paired-devices", value);
      }
    };
  }
});

// src/Core/CacheManager.ts
var CacheManager;
var init_CacheManager = __esm({
  "src/Core/CacheManager.ts"() {
    "use strict";
    CacheManager = class {
      cache;
      timestamps;
      defaultTTL;
      maxSize;
      enableLogging;
      constructor(options = {}) {
        this.cache = /* @__PURE__ */ new Map();
        this.timestamps = /* @__PURE__ */ new Map();
        this.defaultTTL = options.defaultTTL || 5 * 60 * 1e3;
        this.maxSize = options.maxSize || 100;
        this.enableLogging = options.enableLogging || false;
      }
      generateKey(url, params = {}, filters = {}) {
        const sortedPayload = {
          url,
          params,
          filters
        };
        const sortedParams = JSON.stringify(
          sortedPayload,
          Object.keys(sortedPayload).sort()
        );
        return btoa(sortedParams);
      }
      set(key, data, ttl = this.defaultTTL) {
        if (this.cache.size >= this.maxSize) {
          const oldestKey = this.timestamps.keys().next().value;
          if (oldestKey) {
            this.delete(oldestKey);
          }
        }
        this.cache.set(key, data);
        this.timestamps.set(key, {
          createdAt: Date.now(),
          ttl
        });
        if (this.enableLogging) {
          console.log(`[Cache] SET: ${key.substring(0, 20)}...`);
        }
      }
      get(key) {
        if (!this.cache.has(key)) {
          return null;
        }
        const timestamp = this.timestamps.get(key);
        if (!timestamp) {
          return null;
        }
        const now = Date.now();
        if (now - timestamp.createdAt > timestamp.ttl) {
          this.delete(key);
          if (this.enableLogging) {
            console.log(`[Cache] EXPIRED: ${key.substring(0, 20)}...`);
          }
          return null;
        }
        if (this.enableLogging) {
          console.log(`[Cache] HIT: ${key.substring(0, 20)}...`);
        }
        return this.cache.get(key) ?? null;
      }
      delete(key) {
        this.cache.delete(key);
        this.timestamps.delete(key);
        if (this.enableLogging) {
          console.log(`[Cache] DELETE: ${key.substring(0, 20)}...`);
        }
      }
      clear() {
        this.cache.clear();
        this.timestamps.clear();
        if (this.enableLogging) {
          console.log("[Cache] CLEARED");
        }
      }
      invalidateByPattern(pattern) {
        const regex = new RegExp(pattern);
        const keysToDelete = [];
        for (const key of this.cache.keys()) {
          if (regex.test(atob(key))) {
            keysToDelete.push(key);
          }
        }
        keysToDelete.forEach((key) => this.delete(key));
        if (this.enableLogging) {
          console.log(
            `[Cache] INVALIDATED ${keysToDelete.length} entries matching: ${pattern}`
          );
        }
      }
      getStats() {
        return {
          size: this.cache.size,
          maxSize: this.maxSize,
          entries: Array.from(this.timestamps.entries()).map(([key, data]) => ({
            key: atob(key),
            age: Date.now() - data.createdAt,
            ttl: data.ttl
          }))
        };
      }
    };
  }
});

// src/Services/ApiClientBase.ts
import GLib7 from "gi://GLib?version=2.0";
import Gio9 from "gi://Gio?version=2.0";
import Soup from "gi://Soup?version=3.0";
var HttpError, cacheManager, ApiClientBase;
var init_ApiClientBase = __esm({
  "src/Services/ApiClientBase.ts"() {
    "use strict";
    init_CacheManager();
    HttpError = class extends Error {
      status;
      statusText;
      data;
      constructor(status, statusText, data = null) {
        super(`HTTP ${status} ${statusText}`);
        this.name = "HttpError";
        this.status = status;
        this.statusText = statusText;
        this.data = data;
      }
    };
    cacheManager = new CacheManager({
      defaultTTL: 5 * 60 * 1e3,
      // 5 minutes
      maxSize: 100,
      enableLogging: false
      // Set to true for debugging
    });
    ApiClientBase = class {
      baseURL;
      confirmPasswordBaseURL;
      session;
      cookieJar;
      enableCache;
      cacheTTL;
      timeoutMs;
      useBearerAuth;
      xsrfToken = null;
      sessionInitialized = false;
      getAccessToken;
      getRefreshToken;
      setTokens;
      clearTokens;
      onUnauthorized;
      constructor(baseURL, options = {}) {
        this.baseURL = baseURL.replace(/\/+$/, "");
        this.confirmPasswordBaseURL = options.confirmPasswordBaseURL?.replace(
          /\/+$/,
          ""
        );
        this.enableCache = options.enableCache !== false;
        this.cacheTTL = options.cacheTTL ?? 5 * 60 * 1e3;
        this.timeoutMs = options.timeoutMs ?? 3e4;
        this.useBearerAuth = options.useBearerAuth ?? false;
        this.getAccessToken = options.getAccessToken;
        this.getRefreshToken = options.getRefreshToken;
        this.setTokens = options.setTokens;
        this.clearTokens = options.clearTokens;
        this.onUnauthorized = options.onUnauthorized;
        this.session = new Soup.Session();
        this.cookieJar = new Soup.CookieJar();
        this.cookieJar.set_accept_policy(Soup.CookieJarAcceptPolicy.ALWAYS);
        this.session.add_feature(this.cookieJar);
        this.session.set_property("user-agent", "SendMe/1.0");
      }
      detectResponseType(message) {
        try {
          const contentType = message.response_headers.get_content_type() ?? "";
          console.log(`\u{1F4E1} Content-Type: "${contentType}"`);
          if (contentType.includes("application/json") || contentType.includes("+json")) {
            return "json";
          }
          if (contentType.startsWith("text/") || contentType.includes("application/xml") || contentType.includes("application/javascript")) {
            return "text";
          }
          return "bytes";
        } catch (error) {
          console.warn("Failed to detect response type:", error);
          return "text";
        }
      }
      async fetchCsrfToken() {
        const baseUrl = this.baseURL.replace(/\/api$/, "");
        const url = `${baseUrl}/sanctum/csrf-cookie`;
        console.log(`Fetching CSRF: ${url}`);
        const message = Soup.Message.new("GET", url);
        if (!message) {
          throw new Error("Failed to create CSRF request");
        }
        message.request_headers.append("Accept", "application/json");
        await this.sendAsync(message, this.timeoutMs);
        const status = message.get_status();
        console.log("CSRF status:", status);
        if (status < 200 || status >= 300) {
          throw new Error(`CSRF request failed: ${status}`);
        }
        const cookies = this.cookieJar.all_cookies();
        console.log(
          "Cookies received:",
          cookies.map((c) => c.name)
        );
        const xsrf = cookies.find((c) => c.name === "XSRF-TOKEN");
        if (!xsrf) {
          throw new Error("XSRF-TOKEN cookie not received");
        }
        this.xsrfToken = decodeURIComponent(xsrf.value);
        this.sessionInitialized = true;
        console.log("CSRF token successfully initialized");
      }
      getXsrfTokenFromCookieJar() {
        try {
          const cookies = this.cookieJar.all_cookies();
          console.log(`\u{1F36A} Cookie jar has ${cookies.length} cookies`);
          for (const cookie of cookies) {
            if (cookie.name === "XSRF-TOKEN") {
              try {
                return decodeURIComponent(cookie.value);
              } catch {
                return cookie.value;
              }
            }
          }
          return null;
        } catch (error) {
          console.warn("Failed to get XSRF from cookie jar:", error);
          return null;
        }
      }
      getXsrfToken() {
        if (this.xsrfToken) {
          return this.xsrfToken;
        }
        const token = this.getXsrfTokenFromCookieJar();
        if (token) {
          this.xsrfToken = token;
          return token;
        }
        return null;
      }
      async ensureCsrfToken() {
        if (this.useBearerAuth) {
          return;
        }
        if (this.sessionInitialized && this.xsrfToken) {
          return;
        }
        const existingToken = this.getXsrfToken();
        if (existingToken) {
          this.sessionInitialized = true;
          return;
        }
        console.log("\u{1F504} Fetching CSRF token...");
        await this.fetchCsrfToken();
      }
      async get(endpoint, params = {}, filters = {}, cacheOptions = {}) {
        const useCache = cacheOptions.cache !== false && this.enableCache;
        const ttl = cacheOptions.ttl ?? this.cacheTTL;
        const query = this.mergeQuery(params, filters);
        if (useCache) {
          const cacheKey = cacheManager.generateKey(endpoint, params, filters);
          const cachedData = cacheManager.get(cacheKey);
          if (cachedData !== null) {
            return cachedData;
          }
          const response2 = await this.request("GET", endpoint, { query });
          cacheManager.set(cacheKey, response2.data, ttl);
          return response2.data;
        }
        const response = await this.request("GET", endpoint, { query });
        return response.data;
      }
      async post(endpoint, body = {}) {
        await this.ensureCsrfToken();
        const response = await this.request("POST", endpoint, { body });
        this.invalidateCache(endpoint);
        return response;
      }
      async postWeb(endpoint, body = {}) {
        const baseURL = this.confirmPasswordBaseURL ?? MainUrls.ConfirmPasswordUrl;
        const response = await this.request("POST", endpoint, {
          body,
          baseURL,
          skipAuthRefresh: true
        });
        this.invalidateCache(endpoint);
        return response;
      }
      async put(endpoint, body = {}) {
        await this.ensureCsrfToken();
        const response = await this.request("PUT", endpoint, { body });
        this.invalidateCache(endpoint);
        return response;
      }
      async patch(endpoint, body = {}) {
        await this.ensureCsrfToken();
        const response = await this.request("PATCH", endpoint, { body });
        this.invalidateCache(endpoint);
        return response;
      }
      async delete(endpoint) {
        await this.ensureCsrfToken();
        const response = await this.request("DELETE", endpoint);
        this.invalidateCache(endpoint);
        return response;
      }
      invalidateCache(endpoint) {
        const baseEndpoint = endpoint.replace(/\/\d+\/?$/, "");
        cacheManager.invalidateByPattern(baseEndpoint);
      }
      async request(method, endpoint, options = {}) {
        try {
          return await this.sendRequest(method, endpoint, options);
        } catch (error) {
          if (error instanceof HttpError && error.status === 401 && this.useBearerAuth && !options.skipAuthRefresh && await this.tryRefreshToken()) {
            return await this.sendRequest(method, endpoint, {
              ...options,
              skipAuthRefresh: true
            });
          }
          throw error;
        }
      }
      async tryRefreshToken() {
        const refreshToken = this.getRefreshToken?.();
        if (!refreshToken) {
          this.clearTokens?.();
          this.onUnauthorized?.();
          return false;
        }
        try {
          const refreshResponse = await this.sendRequest("POST", "/auth/refresh", {
            body: { refresh: refreshToken },
            skipAuthRefresh: true
          });
          const data = refreshResponse.data;
          const newAccessToken = data.access ?? data.access_token;
          const newRefreshToken = data.refresh ?? data.refresh_token;
          if (newAccessToken && newRefreshToken) {
            this.setTokens?.(newAccessToken, newRefreshToken);
            return true;
          }
          this.clearTokens?.();
          this.onUnauthorized?.();
          return false;
        } catch {
          this.clearTokens?.();
          this.onUnauthorized?.();
          return false;
        }
      }
      async sendRequest(method, endpoint, options = {}) {
        const baseURL = (options.baseURL ?? this.baseURL).replace(/\/+$/, "");
        const url = this.buildUrl(baseURL, endpoint, options.query);
        console.log(`\u{1F4E1} ${method} ${url}`);
        const message = Soup.Message.new(method, url);
        if (!message) {
          throw new Error(`Failed to create request for ${method} ${url}`);
        }
        const headers = this.buildHeaders(options.headers, options.body);
        console.log(`\u{1F4E1} Headers:`, JSON.stringify(headers, null, 2));
        for (const [key, value] of Object.entries(headers)) {
          message.request_headers.append(key, value);
        }
        if (options.body !== void 0 && options.body !== null && method !== "GET") {
          if (options.body instanceof Uint8Array) {
            message.set_request_body_from_bytes(
              "application/octet-stream",
              new GLib7.Bytes(options.body)
            );
          } else {
            const json = JSON.stringify(options.body);
            console.log(`\u{1F4E1} Request body: ${json}`);
            const bytes2 = new TextEncoder().encode(json);
            message.set_request_body_from_bytes(
              "application/json",
              new GLib7.Bytes(bytes2)
            );
          }
        }
        const bytes = await this.sendAsync(
          message,
          options.timeoutMs ?? this.timeoutMs
        );
        const responseType = options.responseType ?? this.detectResponseType(message);
        const data = this.parseResponseBody(bytes, responseType);
        const status = message.get_status();
        const statusText = message.get_reason_phrase() ?? "";
        const responseHeaders = this.readResponseHeaders(message);
        console.log(
          `\u{1F4E1} Response status: ${status}, type: ${responseType} , data : ${data}`
        );
        const rawResponse = new TextDecoder().decode(bytes.toArray());
        console.log("========== API DEBUG ==========");
        console.log("URL:", url);
        console.log("STATUS:", message.get_status());
        console.log("RESPONSE:", rawResponse);
        console.log(
          "COOKIES:",
          this.cookieJar.all_cookies().map((c) => ({
            name: c.name,
            domain: c.domain,
            path: c.path
          }))
        );
        console.log("===============================");
        if (status < 200 || status >= 300) {
          throw new HttpError(status, statusText, data);
        }
        return {
          status,
          data,
          headers: responseHeaders
        };
      }
      debugRequestCookies(url) {
        try {
          const uri = GLib7.Uri.parse(url, GLib7.UriFlags.NONE);
          const cookies = this.cookieJar.get_cookies(uri, true) ?? "";
          const names = cookies.split(";").map((cookie) => cookie.trim().split("=")[0]).filter(Boolean);
          console.log("\u{1F36A} Cookies sent for request:", names);
        } catch (error) {
          console.warn("Cookie debug failed:", error);
        }
      }
      buildHeaders(extraHeaders, body) {
        const headers = {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          ...extraHeaders
        };
        if (!this.useBearerAuth) {
          const xsrfToken = this.getXsrfToken();
          if (xsrfToken) {
            headers["X-XSRF-TOKEN"] = xsrfToken;
            console.log(`\u2705 Added X-XSRF-TOKEN: ${xsrfToken.substring(0, 20)}...`);
          } else {
            console.warn("\u26A0\uFE0F No XSRF token available for headers");
          }
        }
        if (this.useBearerAuth) {
          const token = this.getAccessToken?.();
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
        }
        if (!(body instanceof Uint8Array) && !headers["Content-Type"]) {
          headers["Content-Type"] = "application/json";
        }
        return headers;
      }
      debugCookies() {
        try {
          console.log("=== Cookie Jar Debug ===");
          const cookies = this.cookieJar.all_cookies();
          console.log(`\u{1F4E6} Cookie jar has ${cookies.length} cookies`);
          for (const cookie of cookies) {
            console.log(`\u{1F36A} ${cookie.name} = ${cookie.value.substring(0, 50)}...`);
            console.log(`   Domain: ${cookie.domain}, Path: ${cookie.path}`);
          }
          console.log(
            `\u{1F4CC} Stored XSRF: ${this.xsrfToken ? this.xsrfToken.substring(0, 20) + "..." : "NOT SET"}`
          );
          console.log(`\u{1F4CC} Session initialized: ${this.sessionInitialized}`);
          console.log("=========================");
        } catch (error) {
          console.warn("Failed to debug cookies:", error);
        }
      }
      async refreshCsrfToken() {
        this.xsrfToken = null;
        this.sessionInitialized = false;
        await this.fetchCsrfToken();
      }
      async loginUser(email, password) {
        try {
          console.log("\u{1F504} Starting login...");
          await this.ensureCsrfToken();
          const baseUrl = this.baseURL.replace(/\/api$/, "");
          const url = `${baseUrl}/loginUser`;
          const body = {
            email,
            password,
            appKey: "kE1vAoZ6p9woFMk6UUTle+yD5nwEeDYUO4siHKf4fn0=",
            appName: "Soundora"
          };
          console.log(`\u{1F4E1} POST ${url}`);
          console.log(`\u{1F4E1} Body:`, body);
          const message = Soup.Message.new("POST", url);
          if (!message) {
            throw new Error("Failed to create login request");
          }
          const token = this.getXsrfToken();
          console.log(
            `\u{1F4E1} Using XSRF token: ${token ? token.substring(0, 20) + "..." : "NO TOKEN"}`
          );
          message.request_headers.append("Accept", "application/json");
          message.request_headers.append("Content-Type", "application/json");
          message.request_headers.append("X-Requested-With", "XMLHttpRequest");
          if (token) {
            message.request_headers.append("X-XSRF-TOKEN", token);
          }
          const jsonBody = JSON.stringify(body);
          const bytes = new TextEncoder().encode(jsonBody);
          message.set_request_body_from_bytes(
            "application/json",
            new GLib7.Bytes(bytes)
          );
          const responseBytes = await this.sendAsync(message, this.timeoutMs);
          const status = message.get_status();
          const statusText = message.get_reason_phrase() ?? "";
          const responseText = new TextDecoder().decode(responseBytes.toArray());
          console.log(`\u{1F4E1} Login response status: ${status} ${statusText}`);
          console.log(
            `\u{1F4E1} Login response body: ${responseText.substring(0, 200)}...`
          );
          if (status === 200) {
            try {
              const user = JSON.parse(responseText);
              console.log(`\u2705 Login successful for: ${user.email || user.name}`);
              return user;
            } catch (parseError) {
              console.error("\u274C Failed to parse login response:", parseError);
              return null;
            }
          } else {
            console.error(`\u274C Login failed with status ${status}: ${responseText}`);
            return null;
          }
        } catch (error) {
          console.error("\u274C Login error:", error);
          return null;
        }
      }
      buildUrl(baseURL, endpoint, query) {
        const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
        let url = `${baseURL}${normalizedEndpoint}`;
        if (!query) {
          return url;
        }
        const parts = [];
        for (const [key, value] of Object.entries(query)) {
          if (value === void 0 || value === null) {
            continue;
          }
          if (Array.isArray(value)) {
            for (const item of value) {
              if (item === void 0 || item === null) {
                continue;
              }
              parts.push(
                `${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`
              );
            }
          } else {
            parts.push(
              `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`
            );
          }
        }
        if (parts.length > 0) {
          url += `?${parts.join("&")}`;
        }
        return url;
      }
      mergeQuery(params, filters) {
        const query = { ...params };
        for (const [key, value] of Object.entries(filters)) {
          query[`filters[${key}]`] = value;
        }
        return query;
      }
      readResponseHeaders(message) {
        const headers = {};
        message.response_headers.foreach((name, value) => {
          headers[name] = value;
        });
        return headers;
      }
      parseResponseBody(bytes, responseType) {
        const raw = bytes.toArray();
        if (responseType === "bytes") {
          return raw;
        }
        const text = new TextDecoder().decode(raw);
        if (responseType === "text") {
          return text;
        }
        if (!text.trim()) {
          return null;
        }
        try {
          return JSON.parse(text);
        } catch (error) {
          console.warn("Failed to parse JSON:", text.substring(0, 100));
          return text;
        }
      }
      async sendAsync(message, timeoutMs) {
        return await new Promise((resolve, reject) => {
          const cancellable = new Gio9.Cancellable();
          let finished = false;
          const timeoutId = GLib7.timeout_add(
            GLib7.PRIORITY_DEFAULT,
            timeoutMs,
            () => {
              if (!finished) {
                cancellable.cancel();
              }
              return GLib7.SOURCE_REMOVE;
            }
          );
          this.session.send_and_read_async(
            message,
            GLib7.PRIORITY_DEFAULT,
            cancellable,
            (_session, result) => {
              finished = true;
              if (timeoutId > 0) {
                GLib7.source_remove(timeoutId);
              }
              try {
                const bytes = this.session.send_and_read_finish(result);
                resolve(bytes);
              } catch (error) {
                if (cancellable.is_cancelled()) {
                  reject(new Error(`Request timeout after ${timeoutMs}ms`));
                  return;
                }
                reject(error);
              }
            }
          );
        });
      }
    };
  }
});

// src/Pages/login.ts
import Gtk9 from "gi://Gtk?version=4.0";
import Adw2 from "gi://Adw?version=1";
import GObject3 from "gi://GObject?version=2.0";
var LoginDialog;
var init_login = __esm({
  "src/Pages/login.ts"() {
    "use strict";
    LoginDialog = GObject3.registerClass(
      class LoginDialog2 extends Adw2.Window {
        authService;
        emailEntry = null;
        passwordEntry = null;
        errorLabel = null;
        loginButton = null;
        spinner = null;
        constructor(parent, authService) {
          super({
            transient_for: parent,
            modal: true,
            title: "Welcome to SendMe",
            default_width: 400,
            default_height: 480,
            resizable: false,
            deletable: false
          });
          this.authService = authService;
          const mainBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.VERTICAL,
            spacing: 0,
            margin_top: 0,
            margin_bottom: 0,
            margin_start: 0,
            margin_end: 0
          });
          const headerBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.VERTICAL,
            spacing: 12,
            margin_top: 32,
            margin_bottom: 24,
            margin_start: 24,
            margin_end: 24,
            halign: Gtk9.Align.CENTER
          });
          const appIcon = new Gtk9.Image({
            icon_name: "network-wireless-symbolic",
            pixel_size: 80
          });
          appIcon.add_css_class("accent");
          const titleLabel = new Gtk9.Label({
            label: "SendMe",
            css_classes: ["title-1"],
            halign: Gtk9.Align.CENTER
          });
          const subtitleLabel = new Gtk9.Label({
            label: "Local File Sharing & Sync",
            css_classes: ["dim-label"],
            halign: Gtk9.Align.CENTER
          });
          headerBox.append(appIcon);
          headerBox.append(titleLabel);
          headerBox.append(subtitleLabel);
          const warningBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.HORIZONTAL,
            spacing: 8,
            margin_top: 8,
            margin_bottom: 8,
            margin_start: 24,
            margin_end: 24
          });
          warningBox.add_css_class("warning-box");
          const warningIcon = new Gtk9.Image({
            icon_name: "dialog-warning-symbolic",
            pixel_size: 20
          });
          warningIcon.add_css_class("warning-icon");
          const warningLabel = new Gtk9.Label({
            label: "Please login to use our service",
            wrap: true,
            xalign: 0
          });
          warningLabel.add_css_class("warning-text");
          warningBox.append(warningIcon);
          warningBox.append(warningLabel);
          const formBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.VERTICAL,
            spacing: 12,
            margin_top: 16,
            margin_bottom: 16,
            margin_start: 24,
            margin_end: 24
          });
          const emailBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.VERTICAL,
            spacing: 4
          });
          const emailLabel = new Gtk9.Label({
            label: "Email Address",
            css_classes: ["dim-label", "caption"],
            halign: Gtk9.Align.START
          });
          this.emailEntry = new Gtk9.Entry({
            placeholder_text: "Enter your email",
            css_classes: ["rounded"]
          });
          this.emailEntry.set_icon_from_icon_name(Gtk9.EntryIconPosition.PRIMARY, "user-available-symbolic");
          this.emailEntry.set_icon_tooltip_text(Gtk9.EntryIconPosition.PRIMARY, "Email");
          emailBox.append(emailLabel);
          emailBox.append(this.emailEntry);
          const passwordBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.VERTICAL,
            spacing: 4
          });
          const passwordLabel = new Gtk9.Label({
            label: "Password",
            css_classes: ["dim-label", "caption"],
            halign: Gtk9.Align.START
          });
          this.passwordEntry = new Gtk9.Entry({
            placeholder_text: "Enter your password",
            visibility: false,
            css_classes: ["rounded"]
          });
          this.passwordEntry.set_icon_from_icon_name(Gtk9.EntryIconPosition.PRIMARY, "dialog-password-symbolic");
          this.passwordEntry.set_icon_tooltip_text(Gtk9.EntryIconPosition.PRIMARY, "Password");
          this.passwordEntry.set_icon_from_icon_name(Gtk9.EntryIconPosition.SECONDARY, "eye-not-visible-symbolic");
          this.passwordEntry.set_icon_tooltip_text(Gtk9.EntryIconPosition.SECONDARY, "Show password");
          this.passwordEntry.connect("icon-press", (entry, position) => {
            if (position === Gtk9.EntryIconPosition.SECONDARY) {
              const isVisible = entry.get_visibility();
              entry.set_visibility(!isVisible);
              entry.set_icon_from_icon_name(
                Gtk9.EntryIconPosition.SECONDARY,
                isVisible ? "eye-visible-symbolic" : "eye-not-visible-symbolic"
              );
            }
          });
          passwordBox.append(passwordLabel);
          passwordBox.append(this.passwordEntry);
          this.errorLabel = new Gtk9.Label({
            visible: false,
            wrap: true,
            xalign: 0,
            css_classes: ["error"],
            margin_top: 4
          });
          const buttonBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.HORIZONTAL,
            spacing: 8,
            margin_top: 8,
            halign: Gtk9.Align.END
          });
          const cancelButton = new Gtk9.Button({
            label: "Cancel",
            css_classes: ["pill"]
          });
          cancelButton.connect("clicked", () => {
            this.close();
          });
          const loginButtonBox = new Gtk9.Box({
            orientation: Gtk9.Orientation.HORIZONTAL,
            spacing: 8
          });
          this.spinner = new Gtk9.Spinner({
            spinning: false,
            visible: false
          });
          this.loginButton = new Gtk9.Button({
            label: "Login",
            css_classes: ["suggested-action", "pill"]
          });
          this.loginButton.connect("clicked", () => {
            this.handleLogin();
          });
          loginButtonBox.append(this.spinner);
          loginButtonBox.append(this.loginButton);
          buttonBox.append(cancelButton);
          buttonBox.append(loginButtonBox);
          formBox.append(emailBox);
          formBox.append(passwordBox);
          formBox.append(this.errorLabel);
          formBox.append(buttonBox);
          mainBox.append(headerBox);
          mainBox.append(warningBox);
          mainBox.append(formBox);
          const bottomPadding = new Gtk9.Box({
            margin_bottom: 16
          });
          mainBox.append(bottomPadding);
          this.set_content(mainBox);
          this.emailEntry.connect("activate", () => {
            this.passwordEntry?.grab_focus();
          });
          this.passwordEntry.connect("activate", () => {
            this.handleLogin();
          });
        }
        async handleLogin() {
          if (!this.emailEntry || !this.passwordEntry || !this.loginButton || !this.spinner || !this.errorLabel) {
            return;
          }
          const email = this.emailEntry.get_text().trim();
          const password = this.passwordEntry.get_text();
          this.errorLabel.set_visible(false);
          this.errorLabel.set_label("");
          if (!email || !password) {
            this.errorLabel.set_label("Please enter both email and password.");
            this.errorLabel.set_visible(true);
            return;
          }
          this.spinner.set_visible(true);
          this.spinner.start();
          this.loginButton.set_sensitive(false);
          this.loginButton.set_label("Logging in...");
          try {
            const success = await this.authService.login(email, password, false);
            if (!success) {
              this.errorLabel.set_label("Invalid email or password.");
              this.errorLabel.set_visible(true);
              this.loginButton.set_sensitive(true);
              this.loginButton.set_label("Login");
              this.spinner.stop();
              this.spinner.set_visible(false);
              return;
            }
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
      }
    );
  }
});

// src/Core/urls.ts
var AppUrls;
var init_urls = __esm({
  "src/Core/urls.ts"() {
    "use strict";
    AppUrls = {
      apiBaseUrl: "http://localhost:8000/api",
      webBaseUrl: "http://localhost:8000",
      loginUser: "/loginUser"
    };
  }
});

// src/Core/discoveryService.ts
import GLib8 from "gi://GLib";
import Notify2 from "gi://Notify";
var DiscoveryService;
var init_discoveryService = __esm({
  "src/Core/discoveryService.ts"() {
    "use strict";
    init_gio_2();
    init_FileManager();
    DiscoveryService = class {
      socket = null;
      pairManager;
      fileManager;
      fileService = null;
      discoveryCallbacks = [];
      constructor(pairManager) {
        this.fileManager = new FileManager();
        this.pairManager = pairManager;
        Notify2.init("SendMe");
      }
      start() {
        this.startUdp();
      }
      startUdp() {
        this.socket = new gio_2_default.Socket({
          family: gio_2_default.SocketFamily.IPV4,
          type: gio_2_default.SocketType.DATAGRAM,
          protocol: gio_2_default.SocketProtocol.UDP
        });
        this.socket.init(null);
        this.socket.set_blocking(false);
        this.socket.bind(
          new gio_2_default.InetSocketAddress({
            address: gio_2_default.InetAddress.new_any(gio_2_default.SocketFamily.IPV4),
            port: 45454
          }),
          true
        );
        print("UDP Discovery started on port 45454");
        this.listen();
      }
      listen() {
        if (!this.socket) return;
        const source = this.socket.create_source(GLib8.IOCondition.IN, null);
        source.set_callback(() => {
          try {
            if (!this.socket) {
              return true;
            }
            const result = this.socket.receive_bytes_from(4096, 0, null);
            const bytes = result[0];
            const sender = result[1];
            if (!bytes || !sender) {
              return true;
            }
            const data = bytes.get_data();
            if (!data || data.length === 0) {
              return true;
            }
            const message = new TextDecoder("utf-8").decode(data);
            print(`UDP RECEIVED: ${message}`);
            let packet;
            try {
              packet = JSON.parse(message);
            } catch (e) {
              print(`UDP JSON ERROR: ${e}`);
              return true;
            }
            if (packet.type !== "DISCOVERY") {
              return true;
            }
            const address = sender;
            const ip = address.get_address().to_string();
            print(`ANDROID FOUND: ${packet.name} ${ip}`);
            const device = {
              id: packet.id ?? "android",
              name: packet.name ?? "Android",
              ip,
              os: packet.os ?? "Android",
              lastSeen: Date.now()
            };
            if (this.pairManager.isPaired(device.id)) {
              this.pairManager.updateDevice(device);
            }
            this.notifyDeviceFound(device);
            this.reply(sender);
          } catch (e) {
            print(`\u274C UDP receive error: ${e}`);
          }
          return true;
        });
        source.attach(null);
      }
      reply(sender) {
        if (!this.socket || !sender) {
          return;
        }
        const response = JSON.stringify({
          type: "SENDME_PC",
          id: GLib8.get_host_name(),
          name: GLib8.get_real_name(),
          hostname: GLib8.get_host_name(),
          username: GLib8.get_user_name(),
          os: GLib8.get_os_info("PRETTY_NAME"),
          version: "1.0"
        });
        const data = new TextEncoder().encode(response);
        this.socket.send_to(sender, data, null);
        const address = sender;
        print(`Discovery response sent to ${address.get_address().to_string()}`);
      }
      // Method to wait for device discovery
      waitForDevice(timeout = 3e4) {
        return new Promise((resolve, reject) => {
          const existingDevice = this.pairManager.getDevice();
          if (existingDevice) {
            resolve(existingDevice);
            return;
          }
          let timeoutId = null;
          const callback = (device) => {
            if (timeoutId) {
              GLib8.source_remove(timeoutId);
              timeoutId = null;
            }
            this.removeDiscoveryCallback(callback);
            resolve(device);
          };
          this.addDiscoveryCallback(callback);
          timeoutId = GLib8.timeout_add(GLib8.PRIORITY_DEFAULT, timeout, () => {
            timeoutId = null;
            this.removeDiscoveryCallback(callback);
            reject(new Error("Device discovery timeout"));
            return false;
          });
        });
      }
      // Callback management
      addDiscoveryCallback(callback) {
        this.discoveryCallbacks.push(callback);
      }
      removeDiscoveryCallback(callback) {
        const index = this.discoveryCallbacks.indexOf(callback);
        if (index > -1) {
          this.discoveryCallbacks.splice(index, 1);
        }
      }
      notifyDeviceFound(device) {
        this.discoveryCallbacks.forEach((callback) => {
          try {
            callback(device);
          } catch (e) {
            print("Error in discovery callback:", e);
          }
        });
      }
      stop() {
        if (this.socket) {
          try {
            this.socket.close(null);
          } catch (e) {
          }
          this.socket = null;
        }
      }
    };
  }
});

// src/Pages/setupWizard.ts
import Gtk10 from "gi://Gtk?version=4.0";
import Adw3 from "gi://Adw?version=1";
var SetupWizard;
var init_setupWizard = __esm({
  "src/Pages/setupWizard.ts"() {
    "use strict";
    init_paths();
    SetupWizard = class {
      window;
      stack;
      onComplete;
      constructor(parent, onComplete) {
        this.onComplete = onComplete;
        this.window = new Adw3.ApplicationWindow({
          application: parent.get_application(),
          transient_for: parent,
          modal: true,
          title: "Welcome to SendMe",
          default_width: 560,
          default_height: 600,
          resizable: false
        });
        this.stack = new Gtk10.Stack({
          transition_type: Gtk10.StackTransitionType.SLIDE_LEFT_RIGHT,
          vexpand: true
        });
        this.stack.add_named(this.createWelcomePage(), "welcome");
        this.stack.add_named(this.createFirewallPage(), "firewall");
        this.stack.add_named(this.createAndroidPage(), "android");
        this.window.set_content(this.stack);
      }
      createWelcomePage() {
        const box = new Gtk10.Box({
          orientation: Gtk10.Orientation.VERTICAL,
          spacing: 18,
          halign: Gtk10.Align.CENTER,
          valign: Gtk10.Align.CENTER,
          margin_start: 32,
          margin_end: 32,
          margin_top: 32,
          margin_bottom: 32
        });
        const icon = Gtk10.Image.new_from_file(assetPath("SendmeApp.png"));
        icon.set_pixel_size(128);
        box.append(icon);
        const title = new Gtk10.Label({
          label: "Welcome to SendMe"
        });
        title.add_css_class("title-1");
        box.append(title);
        const description = new Gtk10.Label({
          label: "Connect your Android phone to your Linux desktop.\n\nTransfer files, send SMS, control your phone, browse music, and more.",
          wrap: true,
          justify: Gtk10.Justification.CENTER
        });
        box.append(description);
        const button = new Gtk10.Button({
          label: "Get Started",
          css_classes: ["suggested-action"],
          halign: Gtk10.Align.CENTER
        });
        button.connect("clicked", () => {
          this.stack.set_visible_child_name("firewall");
        });
        box.append(button);
        return box;
      }
      createFirewallPage() {
        const page = new Adw3.StatusPage({
          title: "Network Setup",
          description: "SendMe needs network access to communicate with your Android device.",
          icon_name: "network-wireless-symbolic"
        });
        const box = new Gtk10.Box({
          orientation: Gtk10.Orientation.VERTICAL,
          spacing: 12,
          margin_start: 24,
          margin_end: 24,
          margin_bottom: 24
        });
        const explanation = new Gtk10.Label({
          label: "If UFW is enabled, allow these ports:\n\nUDP 45454 \u2014 Device discovery\nTCP 45455 \u2014 File receiving",
          wrap: true,
          justify: Gtk10.Justification.CENTER
        });
        const commands = new Gtk10.Label({
          label: "sudo ufw allow 45454/udp\nsudo ufw allow 45455/tcp",
          selectable: true,
          wrap: true
        });
        commands.add_css_class("monospace");
        const button = new Gtk10.Button({
          label: "Get Android App",
          css_classes: ["suggested-action"]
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
      createAndroidPage() {
        const page = new Adw3.StatusPage({
          title: "Android app",
          description: "If you dont have android app you can get here and install on your phone ",
          icon_name: "phone-symbolic"
        });
        const box = new Gtk10.Box({
          orientation: Gtk10.Orientation.VERTICAL,
          spacing: 12,
          margin_start: 24,
          margin_end: 24,
          margin_bottom: 24
        });
        const androidDownloadbutton = new Gtk10.Button({
          label: "Download Android App"
        });
        const button = new Gtk10.Button({
          label: "Continue to Discovery",
          css_classes: ["suggested-action"]
        });
        androidDownloadbutton.connect("clicked", () => {
        });
        button.connect("clicked", () => {
          this.window.close();
          this.onComplete();
        });
        box.append(androidDownloadbutton);
        box.append(button);
        page.set_child(box);
        return page;
      }
      present() {
        this.window.present();
      }
    };
  }
});

// src/Core/TrayIcon.ts
import Gio10 from "gi://Gio?version=2.0";
import GLib9 from "gi://GLib?version=2.0";
var SNI_XML, MENU_XML, TrayIcon;
var init_TrayIcon = __esm({
  "src/Core/TrayIcon.ts"() {
    "use strict";
    SNI_XML = `
<node><interface name="org.kde.StatusNotifierItem">
  <property name="Category" type="s" access="read"/>
  <property name="Id" type="s" access="read"/>
  <property name="Title" type="s" access="read"/>
  <property name="Status" type="s" access="read"/>
  <property name="WindowId" type="u" access="read"/>
  <property name="IconName" type="s" access="read"/>
  <property name="IconThemePath" type="s" access="read"/>
  <property name="Menu" type="o" access="read"/>
  <property name="ItemIsMenu" type="b" access="read"/>
  <method name="Activate"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
  <method name="SecondaryActivate"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
  <method name="ContextMenu"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
  <method name="Scroll"><arg type="i" direction="in"/><arg type="s" direction="in"/></method>
  <signal name="NewIcon"/>
  <signal name="NewStatus"><arg type="s"/></signal>
</interface></node>`;
    MENU_XML = `
<node><interface name="com.canonical.dbusmenu">
  <method name="GetLayout">
    <arg type="i" direction="in" name="parentId"/>
    <arg type="i" direction="in" name="recursionDepth"/>
    <arg type="as" direction="in" name="propertyNames"/>
    <arg type="u" direction="out" name="revision"/>
    <arg type="(ia{sv}av)" direction="out" name="layout"/>
  </method>
  <method name="Event">
    <arg type="i" direction="in" name="id"/>
    <arg type="s" direction="in" name="eventId"/>
    <arg type="v" direction="in" name="data"/>
    <arg type="u" direction="in" name="timestamp"/>
  </method>
  <method name="AboutToShow">
    <arg type="i" direction="in" name="id"/>
    <arg type="b" direction="out" name="needUpdate"/>
  </method>
  <property name="Version" type="u" access="read"/>
  <property name="TextDirection" type="s" access="read"/>
  <property name="Status" type="s" access="read"/>
  <signal name="LayoutUpdated"><arg type="u" name="revision"/><arg type="i" name="parent"/></signal>
</interface></node>`;
    TrayIcon = class {
      opts;
      ownerId = 0;
      sniExport = null;
      menuExport = null;
      items = [
        { id: 1, label: "Open", action: () => this.opts.onOpen() },
        { id: 2, label: "Refresh", action: () => this.opts.onRefresh() },
        { id: 3, label: "Exit", action: () => this.opts.onExit() }
      ];
      constructor(opts) {
        this.opts = opts;
      }
      start() {
        const busName = "com.nearby.sendme.app.Tray";
        this.ownerId = Gio10.bus_own_name(
          Gio10.BusType.SESSION,
          busName,
          Gio10.BusNameOwnerFlags.NONE,
          (connection) => this.exportObjects(connection),
          (connection) => this.register(connection, busName),
          () => console.warn("Tray: could not own bus name")
        );
      }
      stop() {
        this.sniExport?.unexport();
        this.menuExport?.unexport();
        if (this.ownerId) Gio10.bus_unown_name(this.ownerId);
        this.ownerId = 0;
      }
      exportObjects(connection) {
        const dir = GLib9.path_get_dirname(this.opts.iconPath);
        const base = GLib9.path_get_basename(this.opts.iconPath).replace(/\.png$/i, "");
        const sni = {
          Category: "ApplicationStatus",
          Id: "sendme",
          Title: this.opts.title,
          Status: "Active",
          WindowId: 0,
          IconName: base,
          IconThemePath: dir,
          Menu: "/MenuBar",
          ItemIsMenu: false,
          Activate: () => this.opts.onOpen(),
          // left click
          SecondaryActivate: () => {
          },
          ContextMenu: () => {
          },
          Scroll: () => {
          }
        };
        const menu = {
          Version: 3,
          TextDirection: "ltr",
          Status: "normal",
          GetLayout: () => {
            const children = this.items.map(
              (i) => new GLib9.Variant("(ia{sv}av)", [
                i.id,
                {
                  label: new GLib9.Variant("s", i.label),
                  enabled: new GLib9.Variant("b", true),
                  visible: new GLib9.Variant("b", true)
                },
                []
              ])
            );
            return new GLib9.Variant("(u(ia{sv}av))", [
              1,
              [0, { "children-display": new GLib9.Variant("s", "submenu") }, children]
            ]);
          },
          Event: (id, eventId) => {
            if (eventId !== "clicked") return;
            this.items.find((i) => i.id === id)?.action();
          },
          AboutToShow: () => false
        };
        this.sniExport = Gio10.DBusExportedObject.wrapJSObject(SNI_XML, sni);
        this.sniExport.export(connection, "/StatusNotifierItem");
        this.menuExport = Gio10.DBusExportedObject.wrapJSObject(MENU_XML, menu);
        this.menuExport.export(connection, "/MenuBar");
      }
      register(connection, busName) {
        connection.call(
          "org.kde.StatusNotifierWatcher",
          "/StatusNotifierWatcher",
          "org.kde.StatusNotifierWatcher",
          "RegisterStatusNotifierItem",
          new GLib9.Variant("(s)", [busName]),
          null,
          Gio10.DBusCallFlags.NONE,
          -1,
          null,
          (source, result) => {
            try {
              source.call_finish(result);
              console.log("Tray icon registered");
            } catch (e) {
              console.warn("No StatusNotifierWatcher (tray unsupported):", e);
            }
          }
        );
      }
    };
  }
});

// src/apis/app_service.ts
var AppService;
var init_app_service = __esm({
  "src/apis/app_service.ts"() {
    "use strict";
    init_AppConfig();
    AppService = class {
      constructor(api, settings) {
        this.api = api;
        this.settings = settings;
      }
      api;
      settings;
      async GetAppServices() {
        const response = await this.api.get(
          "GetAppService",
          {
            appKey: AppConfig.AppKey,
            appName: AppConfig.AppName
          },
          { "serviceActivatedCode": "SM_PRO" },
          {
            cache: false,
            ttl: 5 * 60 * 1e3
          }
        );
        console.log(response);
        return response;
      }
    };
  }
});

// src/main.ts
import Gtk11 from "gi://Gtk?version=4.0";
import Adw4 from "gi://Adw?version=1";
import Gio11 from "gi://Gio?version=2.0";
import GLib10 from "gi://GLib?version=2.0";
import Gdk3 from "gi://Gdk?version=4.0";
import Notify3 from "gi://Notify";
var require_main = __commonJS({
  "src/main.ts"() {
    init_phone_page();
    init_send_page();
    init_sms_page();
    init_receive_page();
    init_music_page();
    init_settings_page();
    init_camera_page();
    init_auth_service();
    init_settings_store();
    init_ApiClientBase();
    init_login();
    init_urls();
    init_discoveryService();
    init_PairManager();
    init_TcpClient();
    init_setupWizard();
    init_TrayIcon();
    init_paths();
    init_app_service();
    Adw4.init();
    var SendMeApp = class {
      app;
      settingsStore;
      apiClient;
      authService;
      appService;
      mainWindow = null;
      musicPage = null;
      discoveryService;
      pairManager;
      sendPage = null;
      isLoginShown = false;
      currentContent = null;
      isPair = false;
      isShowingMainUI = false;
      discoveryCallback = null;
      tcpClient = null;
      tray = null;
      constructor() {
        this.settingsStore = new SettingsStore();
        this.pairManager = new PairManager(this.settingsStore);
        this.discoveryService = new DiscoveryService(this.pairManager);
        this.app = new Adw4.Application({
          application_id: "com.nearby.sendme.app",
          flags: Gio11.ApplicationFlags.FLAGS_NONE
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
          }
        });
        this.authService = new AuthService(this.apiClient, this.settingsStore);
        this.appService = new AppService(this.apiClient, this.settingsStore);
        this.loadCss();
        this.app.connect("activate", () => this.onActivate());
      }
      async GetProService() {
        try {
          const data = await this.appService.GetAppServices();
          if (data && Array.isArray(data)) {
            console.log("is array");
            this.ShowServicesDialog(data, this.mainWindow);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          console.error("GetProService error:", message);
        }
      }
      ShowServicesDialog(data, parent) {
        const dialog = new Gtk11.Dialog({
          title: "Available Services",
          transient_for: parent,
          modal: true
        });
        dialog.set_default_size(500, 450);
        dialog.add_button("Close", Gtk11.ResponseType.CLOSE);
        const content = dialog.get_content_area();
        const listBox = new Gtk11.ListBox({
          selection_mode: Gtk11.SelectionMode.NONE
        });
        const scroll = new Gtk11.ScrolledWindow({
          vexpand: true,
          hexpand: true,
          min_content_height: 300
        });
        scroll.set_child(listBox);
        content.append(scroll);
        data.forEach((service) => {
          const row = new Gtk11.ListBoxRow();
          const box = new Gtk11.Box({
            orientation: Gtk11.Orientation.VERTICAL,
            spacing: 6,
            margin_top: 12,
            margin_bottom: 12,
            margin_start: 12,
            margin_end: 12
          });
          const name = new Gtk11.Label({
            label: service.name,
            xalign: 0,
            wrap: true
          });
          name.add_css_class("heading");
          const description = new Gtk11.Label({
            label: service.description || "No description available",
            xalign: 0,
            wrap: true
          });
          description.add_css_class("dim-label");
          const details = new Gtk11.Label({
            label: `Activation Code: ${service.serviceActivatedCode}`,
            xalign: 0
          });
          const status = new Gtk11.Label({
            label: service.isActive ? "Active" : "Inactive",
            xalign: 0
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
      setupTray() {
        this.tray = new TrayIcon({
          iconPath: assetPath("SendmeApp.png"),
          title: "SendMe",
          onOpen: () => this.showWindow(),
          onRefresh: () => this.refresh(),
          onExit: () => this.exitApp()
        });
        this.tray.start();
        this.app.hold();
        this.mainWindow?.set_hide_on_close(true);
      }
      showWindow() {
        if (!this.mainWindow) return;
        this.mainWindow.unminimize();
        this.mainWindow.present();
      }
      refresh() {
        print("Tray: refresh requested");
      }
      exitApp() {
        this.tray?.stop();
        this.cleanup();
        this.app.release();
        this.app.quit();
      }
      loadCss() {
        try {
          const cssProvider = new Gtk11.CssProvider();
          const cssFile = Gio11.File.new_for_path("style.css");
          if (cssFile.query_exists(null)) {
            const [success, cssData] = cssFile.load_contents(null);
            if (success) {
              cssProvider.load_from_data(new TextDecoder().decode(cssData), 1);
              const display = Gdk3.Display.get_default();
              if (display) {
                Gtk11.StyleContext.add_provider_for_display(
                  display,
                  cssProvider,
                  Gtk11.STYLE_PROVIDER_PRIORITY_APPLICATION
                );
                print("CSS loaded successfully");
              }
            }
          } else {
            print("style.css not found, using default styles");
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
            const display = Gdk3.Display.get_default();
            if (display) {
              Gtk11.StyleContext.add_provider_for_display(
                display,
                cssProvider,
                Gtk11.STYLE_PROVIDER_PRIORITY_APPLICATION
              );
              print("Default CSS loaded");
            }
          }
        } catch (e) {
          print("Could not load CSS:", e);
        }
      }
      showLogin(parentWindow = null) {
        if (this.isLoginShown) return;
        const target = parentWindow || this.mainWindow;
        if (!target) {
          print("No target window for login");
          return;
        }
        const dialog = new LoginDialog(target, this.authService);
        dialog.connect("close-request", () => {
          this.isLoginShown = false;
          if (this.authService.isLoggedIn()) {
            print("Login successful, proceeding...");
            GLib10.timeout_add(GLib10.PRIORITY_DEFAULT, 100, () => {
              this.startDiscovery();
              return false;
            });
          } else {
            print("Login cancelled/failed");
            GLib10.timeout_add(GLib10.PRIORITY_DEFAULT, 500, () => {
              this.showLogin(this.mainWindow);
              return false;
            });
          }
          return false;
        });
        dialog.present();
      }
      startDiscovery() {
        print("Starting discovery...");
        this.isPair = false;
        this.isShowingMainUI = false;
        this.showWaitingForDevice();
        this.discoveryService.start();
      }
      showWaitingForDevice() {
        if (!this.mainWindow) {
          return;
        }
        this.mainWindow.set_content(null);
        const mainBox = new Gtk11.Box({
          orientation: Gtk11.Orientation.VERTICAL,
          spacing: 24,
          margin_top: 48,
          margin_bottom: 48,
          margin_start: 24,
          margin_end: 24
        });
        const statusPage = new Adw4.StatusPage({
          title: "Waiting for device...",
          description: "Make sure your Android device has the SendMe app open and is on the same network.",
          icon_name: "network-wireless-symbolic"
        });
        const spinner = new Gtk11.Spinner({
          spinning: true,
          halign: Gtk11.Align.CENTER,
          margin_top: 24
        });
        const buttonBox = new Gtk11.Box({
          orientation: Gtk11.Orientation.VERTICAL,
          spacing: 8,
          halign: Gtk11.Align.CENTER,
          margin_top: 16
        });
        const retryButton = new Gtk11.Button({
          label: "Retry Discovery",
          css_classes: ["pill"]
        });
        retryButton.connect("clicked", () => {
          this.discoveryService.start();
          print("Discovery retried");
        });
        const manualButton = new Gtk11.Button({
          label: "Manual Entry",
          css_classes: ["pill"]
        });
        manualButton.connect("clicked", () => {
          this.showManualEntryDialog();
        });
        buttonBox.append(retryButton);
        buttonBox.append(manualButton);
        const devicesBox = new Gtk11.Box({
          orientation: Gtk11.Orientation.VERTICAL,
          spacing: 12,
          margin_top: 24,
          hexpand: true
        });
        const devicesTitle = new Gtk11.Label({
          label: "Previously Paired Devices",
          xalign: 0,
          css_classes: ["title-3"]
        });
        devicesBox.append(devicesTitle);
        const devices = this.pairManager.getDevices();
        if (devices.length === 0) {
          devicesBox.append(
            new Gtk11.Label({
              label: "No paired devices yet.",
              css_classes: ["dim-label"]
            })
          );
        }
        for (const device of devices) {
          const row = new Adw4.ActionRow({
            title: device.name,
            subtitle: `${device.os} \u2022 ${device.ip}`
          });
          row.add_prefix(
            new Gtk11.Image({
              icon_name: "phone-symbolic",
              pixel_size: 24
            })
          );
          const connectButton = new Gtk11.Button({
            label: "Connect",
            valign: Gtk11.Align.CENTER,
            css_classes: ["suggested-action", "pill"]
          });
          connectButton.connect("clicked", () => {
            this.connectToDevice(device);
          });
          row.add_suffix(connectButton);
          devicesBox.append(row);
        }
        mainBox.append(statusPage);
        mainBox.append(spinner);
        mainBox.append(buttonBox);
        mainBox.append(devicesBox);
        this.currentContent = mainBox;
        this.mainWindow.set_content(mainBox);
        this.mainWindow.present();
        if (this.discoveryCallback) {
          this.discoveryService.removeDiscoveryCallback(this.discoveryCallback);
          this.discoveryCallback = null;
        }
        this.discoveryCallback = (device) => {
          if (this.isPair || this.isShowingMainUI) {
            print("Ignoring duplicate device discovery");
            return;
          }
          print(`Device found: ${device.name} ${device.ip}`);
          const isKnownDevice = this.pairManager.isPaired(device.id);
          if (isKnownDevice) {
            this.pairManager.updateDevice(device);
            this.connectToDiscoveredDevice(device);
            return;
          }
          const dialog = new Adw4.AlertDialog({
            heading: "New device found",
            body: `Allow "${device.name}" (${device.ip}) to pair with SendMe?`
          });
          dialog.add_response("reject", "Reject");
          dialog.add_response("approve", "Approve");
          dialog.set_response_appearance(
            "approve",
            Adw4.ResponseAppearance.SUGGESTED
          );
          dialog.set_default_response("approve");
          dialog.set_close_response("reject");
          dialog.choose(this.mainWindow, null, (source, result) => {
            const response = dialog.choose_finish(result);
            if (response !== "approve") {
              print(`Pairing rejected: ${device.name}`);
              return;
            }
            this.pairManager.addDevice(device);
            print(`Device approved and paired: ${device.name}`);
            this.connectToDiscoveredDevice(device);
          });
        };
        this.discoveryService.addDiscoveryCallback(this.discoveryCallback);
      }
      connectToDiscoveredDevice(device) {
        this.isPair = true;
        this.pairManager.setActiveDevice(device);
        this.startTcpClient(device);
        if (this.discoveryCallback) {
          this.discoveryService.removeDiscoveryCallback(this.discoveryCallback);
          this.discoveryCallback = null;
        }
        GLib10.idle_add(GLib10.PRIORITY_DEFAULT, () => {
          if (!this.isShowingMainUI) {
            this.showMainUI();
          }
          return GLib10.SOURCE_REMOVE;
        });
      }
      connectToDevice(device) {
        print(`Connecting to ${device.name} (${device.ip})`);
        this.pairManager.setActiveDevice(device);
        this.isPair = true;
        this.startTcpClient(device);
        this.showMainUI();
      }
      showManualEntryDialog() {
        if (!this.mainWindow) return;
        const dialog = new Gtk11.Dialog({
          title: "Manual Device Entry",
          modal: true,
          resizable: false,
          default_width: 400,
          transient_for: this.mainWindow
        });
        const content = new Gtk11.Box({
          orientation: Gtk11.Orientation.VERTICAL,
          spacing: 12,
          margin_top: 16,
          margin_bottom: 16,
          margin_start: 16,
          margin_end: 16
        });
        const ipEntry = new Adw4.EntryRow({
          title: "Device IP Address",
          text: "Enter IP address (e.g., 192.168.1.100)"
        });
        const nameEntry = new Adw4.EntryRow({
          title: "Device Name (Optional)",
          text: "Enter a friendly name"
        });
        content.append(ipEntry);
        content.append(nameEntry);
        const buttonBox = new Gtk11.Box({
          halign: Gtk11.Align.END,
          spacing: 8,
          margin_top: 12
        });
        const cancelBtn = new Gtk11.Button({
          label: "Cancel",
          css_classes: ["pill"]
        });
        cancelBtn.connect("clicked", () => dialog.close());
        const saveBtn = new Gtk11.Button({
          label: "Connect",
          css_classes: ["suggested-action", "pill"]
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
            ip,
            os: "Android",
            lastSeen: Date.now()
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
      showMainUI() {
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
        this.mainWindow.set_content(null);
        const device = this.pairManager.getDevice();
        const deviceName = device?.name || "Unknown";
        const deviceIp = device?.ip || "";
        const rootBox = new Gtk11.Box({
          orientation: Gtk11.Orientation.VERTICAL
        });
        const headerBar = new Adw4.HeaderBar();
        const titleWidget = new Adw4.WindowTitle({
          title: `SendMe - ${deviceName}`,
          subtitle: `Connected to ${deviceIp}`
        });
        headerBar.set_title_widget(titleWidget);
        const loginButton = new Gtk11.Button({
          icon_name: this.settingsStore.loginUser ? "avatar-default-symbolic" : "system-users-symbolic",
          tooltip_text: this.settingsStore.loginUser ? "Account" : "Login",
          valign: Gtk11.Align.CENTER
        });
        loginButton.connect("clicked", () => {
          if (!this.settingsStore.loginUser) {
            this.showLogin();
          } else {
            this.showAccountDialog();
          }
        });
        const proServiceButton = new Gtk11.Button({
          icon_name: "graphics-symbolic",
          tooltip_text: "Pro Service",
          valign: Gtk11.Align.CENTER
        });
        loginButton.add_css_class("flat");
        proServiceButton.add_css_class("flat");
        proServiceButton.connect("clicked", () => {
          this.GetProService();
        });
        const aboutButton = new Gtk11.Button({
          icon_name: "help-about-symbolic",
          tooltip_text: "About SendMe",
          valign: Gtk11.Align.CENTER
        });
        aboutButton.connect("clicked", () => {
          const aboutWindow = new Adw4.AboutWindow({
            transient_for: this.mainWindow,
            // Your main window
            modal: true,
            application_name: "SendMe",
            application_icon: "com.nearby.sendme.app",
            developer_name: "Nearby",
            version: "1.0.1-beta",
            comments: "A simple and fast file-sharing application for Linux and Android.",
            website: "https://github.com/erfanxvv/SendMe",
            developers: ["Nearby"],
            copyright: "\xA9 2026 SendMe"
          });
          aboutWindow.add_link(
            "GitHub Repository",
            "https://github.com/erfanxvv/SendMe"
          );
          aboutWindow.present();
        });
        headerBar.pack_end(loginButton);
        headerBar.pack_end(proServiceButton);
        headerBar.pack_end(aboutButton);
        const statusBox = new Gtk11.Box({
          orientation: Gtk11.Orientation.HORIZONTAL,
          spacing: 6
        });
        const statusIcon = new Gtk11.Image({
          icon_name: "network-wireless-symbolic",
          pixel_size: 16
        });
        const statusLabel = new Gtk11.Label({
          label: "\u25CF Online"
        });
        statusLabel.add_css_class("accent");
        statusBox.append(statusIcon);
        statusBox.append(statusLabel);
        headerBar.pack_end(statusBox);
        const viewStack = new Adw4.ViewStack({
          vexpand: true,
          hexpand: true
        });
        this.sendPage = new SendPage(
          this.discoveryService,
          this.pairManager,
          this.tcpClient
        );
        const sendWidget = this.sendPage.createSendPage();
        viewStack.add_titled(sendWidget, "send", "Send");
        const sendPageObj = viewStack.get_page(sendWidget);
        if (sendPageObj) {
          sendPageObj.set_icon_name("document-send-symbolic");
        }
        const receivePage = new ReceivePage(this.tcpClient).createReceivePage();
        viewStack.add_titled(receivePage, "receive", "Receive");
        const receivePageObj = viewStack.get_page(receivePage);
        if (receivePageObj) {
          receivePageObj.set_icon_name("network-wireless-symbolic");
        }
        const smsPage = new SmsPage(
          this.pairManager,
          this.tcpClient
        ).createSmsPage();
        viewStack.add_titled(smsPage, "sms", "SMS");
        const smsPageObj = viewStack.get_page(smsPage);
        if (smsPageObj) {
          smsPageObj.set_icon_name("chat-message-new-symbolic");
        }
        const phonePage = new PhonePage(
          this.mainWindow,
          this.tcpClient
        ).createPhonePage();
        viewStack.add_titled(phonePage, "phone", "Phone");
        const phonePageObj = viewStack.get_page(phonePage);
        if (phonePageObj) {
          phonePageObj.set_icon_name("call-start-symbolic");
        }
        this.musicPage = new MusicPage(this.tcpClient);
        const musicWidget = this.musicPage.createMusicPage();
        viewStack.add_titled(musicWidget, "music", "Music");
        const musicPageObj = viewStack.get_page(musicWidget);
        if (musicPageObj) {
          musicPageObj.set_icon_name("music-artist-symbolic");
        }
        const cameraPage = new CameraPage(this.tcpClient).createCameraPage();
        viewStack.add_titled(cameraPage, "camera", "Camera");
        const cameraPageObj = viewStack.get_page(cameraPage);
        if (cameraPageObj) {
          cameraPageObj.set_icon_name("camera-photo-symbolic");
        }
        const settingsPage = new SettingsPage().createSettingsPage(this.mainWindow);
        viewStack.add_titled(settingsPage, "settings", "Settings");
        const settingsPageObj = viewStack.get_page(settingsPage);
        if (settingsPageObj) {
          settingsPageObj.set_icon_name("preferences-system-symbolic");
        }
        viewStack.connect("notify::visible-child-name", () => {
          const pageName = viewStack.get_visible_child_name();
          print(`[UI] Active page: ${pageName}`);
          if (pageName === "music") {
            print("[Music] Loading music library...");
          }
        });
        const switcher = new Adw4.ViewSwitcherBar({
          stack: viewStack,
          reveal: true
        });
        rootBox.append(headerBar);
        rootBox.append(viewStack);
        rootBox.append(switcher);
        this.currentContent = rootBox;
        this.mainWindow.set_content(rootBox);
        this.mainWindow.present();
        print("Main UI presented");
      }
      onActivate() {
        this.mainWindow = new Adw4.ApplicationWindow({
          application: this.app,
          title: "SendMe",
          default_width: 1280,
          default_height: 720
        });
        const settings = new Gio11.Settings({
          schema_id: "com.nearby.sendme.app"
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
      showAccountDialog() {
        const user = this.settingsStore.username;
        if (!user) return;
        const dialog = new Adw4.MessageDialog({
          heading: "Your Account",
          body: "Welcome to SendMe!",
          transient_for: this.mainWindow
        });
        const content = new Gtk11.Box({
          orientation: Gtk11.Orientation.VERTICAL,
          spacing: 12
        });
        content.set_margin_top(12);
        content.set_margin_bottom(12);
        const avatar = new Gtk11.Image({
          icon_name: "avatar-default-symbolic",
          pixel_size: 64,
          halign: Gtk11.Align.CENTER
        });
        content.append(avatar);
        const username = new Gtk11.Label({
          label: user ?? "SendMe User",
          halign: Gtk11.Align.CENTER
        });
        username.add_css_class("title-2");
        content.append(username);
        const separator = new Gtk11.Separator({
          orientation: Gtk11.Orientation.HORIZONTAL
        });
        content.append(separator);
        const coffeeTitle = new Gtk11.Label({
          label: "\u2615 Support SendMe",
          halign: Gtk11.Align.CENTER
        });
        coffeeTitle.add_css_class("title-3");
        content.append(coffeeTitle);
        const coffeeDescription = new Gtk11.Label({
          label: "Enjoying SendMe? Support its development by buying me a coffee!",
          wrap: true,
          justify: Gtk11.Justification.CENTER,
          halign: Gtk11.Align.CENTER
        });
        coffeeDescription.add_css_class("dim-label");
        content.append(coffeeDescription);
        const donationBox = new Gtk11.Box({
          orientation: Gtk11.Orientation.HORIZONTAL,
          spacing: 12,
          homogeneous: true
        });
        donationBox.set_halign(Gtk11.Align.CENTER);
        const coffee5 = new Gtk11.Button({
          label: "\u2615 $5",
          hexpand: true
        });
        coffee5.add_css_class("suggested-action");
        coffee5.connect("clicked", () => {
        });
        const coffee10 = new Gtk11.Button({
          label: "\u2615 $10",
          hexpand: true
        });
        coffee10.connect("clicked", () => {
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
      cleanup() {
        if (this.sendPage) {
          this.sendPage.cleanup();
        }
        if (this.discoveryService) {
          this.discoveryService.stop();
        }
        this.musicPage?.cleanup();
      }
      run(argv) {
        return this.app.run(argv);
      }
      startTcpClient(device) {
        if (this.tcpClient) {
          print("TCP client already running");
          return;
        }
        print(`Starting TCP client for ${device.ip}`);
        console.log("main client");
        this.tcpClient = new TcpClient(device);
        this.tcpClient.startFileServer();
        this.SetupEventAndroid();
        print("TCP file server started");
      }
      SetupEventAndroid() {
        Notify3.init("SendMe");
        this.tcpClient.onDeviceEvent((event) => {
          console.log("PHONE EVENT:", event.event, event.data);
          if (event.event === "Test_Test") {
            const notification = Notify3.Notification.new(
              "Incoming test event",
              "test",
              null
            );
            notification.show();
          }
          if (event.event === "INCOMING_CALL") {
            const name = String(event.data.name ?? "Unknown caller");
            const number = String(event.data.number ?? "");
            const notification = Notify3.Notification.new(
              "Incoming call",
              `${name}
${number}`,
              null
            );
            notification.show();
            console.log("Incoming call:", name, number);
          }
        });
      }
    };
    var app = new SendMeApp();
    app.run([]);
  }
});
export default require_main();
