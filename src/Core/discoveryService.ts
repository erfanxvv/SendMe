import Gio from "@girs/gio-2.0";
import GLib from "gi://GLib";
import { FileManager } from "./FileManager";
import Notify from "gi://Notify";
import { PairManager } from "./PairManager";
import { PairedDevice } from "./devicestype";

export class DiscoveryService {
  private socket: Gio.Socket | null = null;
  private pairManager: PairManager;
  private fileManager: FileManager;
  private fileService: Gio.SocketService | null = null;
  private discoveryCallbacks: ((device: PairedDevice) => void)[] = [];

  constructor(pairManager: PairManager) {
    this.fileManager = new FileManager();
    this.pairManager = pairManager;
    Notify.init("SendMe");
  }

  start() {
    this.startUdp();
  }

  private startUdp() {
    this.socket = new Gio.Socket({
      family: Gio.SocketFamily.IPV4,
      type: Gio.SocketType.DATAGRAM,
      protocol: Gio.SocketProtocol.UDP,
    });

    this.socket.init(null);
    this.socket.set_blocking(false);

    this.socket.bind(
      new Gio.InetSocketAddress({
        address: Gio.InetAddress.new_any(Gio.SocketFamily.IPV4),
        port: 45454,
      }),
      true,
    );

    print("UDP Discovery started on port 45454");
    this.listen();
  }

  private listen() {
    if (!this.socket) return;

    const source = this.socket.create_source(GLib.IOCondition.IN, null);

    source.set_callback(() => {
      try {
        if (!this.socket) {
          return true;
        }

        /*
         * Receive the UDP packet and sender address.
         *
         * receive_bytes_from() returns:
         *
         * [
         *   GLib.Bytes,
         *   Gio.SocketAddress
         * ]
         */
        const result = this.socket.receive_bytes_from(4096, 0, null);

        const bytes = result[0];
        const sender = result[1];

        if (!bytes || !sender) {
          return true;
        }

        /*
         * GLib.Bytes -> Uint8Array
         */
        const data = bytes.get_data();

        if (!data || data.length === 0) {
          return true;
        }

        const message = new TextDecoder("utf-8").decode(data);

        print(`UDP RECEIVED: ${message}`);

        let packet: any;

        try {
          packet = JSON.parse(message);
        } catch (e) {
          print(`UDP JSON ERROR: ${e}`);
          return true;
        }

        if (packet.type !== "DISCOVERY") {
          return true;
        }

        const address = sender as Gio.InetSocketAddress;

        const ip = address.get_address().to_string();

        print(`ANDROID FOUND: ${packet.name} ${ip}`);

        const device: PairedDevice = {
          id: packet.id ?? "android",

          name: packet.name ?? "Android",

          ip,

          os: packet.os ?? "Android",

          lastSeen: Date.now(),
        };

        if (this.pairManager.isPaired(device.id)) {
          this.pairManager.updateDevice(device);
        }
        /*
         * IMPORTANT:
         * notify the UI / waitForDevice().
         */
        this.notifyDeviceFound(device);

        /*
         * Send response back to Android.
         */
        this.reply(sender);
      } catch (e) {
        print(`❌ UDP receive error: ${e}`);
      }

      return true;
    });

    source.attach(null);
  }
  private reply(sender: Gio.SocketAddress | null) {
    if (!this.socket || !sender) {
      return;
    }

    const response = JSON.stringify({
      type: "SENDME_PC",

      id: GLib.get_host_name(),

      name: GLib.get_real_name(),

      hostname: GLib.get_host_name(),

      username: GLib.get_user_name(),

      os: GLib.get_os_info("PRETTY_NAME"),

      version: "1.0",
    });

    const data = new TextEncoder().encode(response);

    this.socket.send_to(sender, data, null);

    const address = sender as Gio.InetSocketAddress;

    print(`Discovery response sent to ${address.get_address().to_string()}`);
  }

  // Method to wait for device discovery
  public waitForDevice(timeout: number = 30000): Promise<PairedDevice> {
    return new Promise((resolve, reject) => {
      // Check if device already exists
      const existingDevice = this.pairManager.getDevice();
      if (existingDevice) {
        resolve(existingDevice);
        return;
      }

      let timeoutId: number | null = null;

      const callback = (device: PairedDevice) => {
        if (timeoutId) {
          GLib.source_remove(timeoutId);
          timeoutId = null;
        }
        this.removeDiscoveryCallback(callback);
        resolve(device);
      };

      // Add callback
      this.addDiscoveryCallback(callback);

      // Set timeout
      timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, timeout, () => {
        timeoutId = null;
        this.removeDiscoveryCallback(callback);
        reject(new Error("Device discovery timeout"));
        return false;
      });
    });
  }

  // Callback management
  public addDiscoveryCallback(callback: (device: PairedDevice) => void): void {
    this.discoveryCallbacks.push(callback);
  }

  public removeDiscoveryCallback(
    callback: (device: PairedDevice) => void,
  ): void {
    const index = this.discoveryCallbacks.indexOf(callback);
    if (index > -1) {
      this.discoveryCallbacks.splice(index, 1);
    }
  }

  private notifyDeviceFound(device: PairedDevice): void {
    this.discoveryCallbacks.forEach((callback) => {
      try {
        callback(device);
      } catch (e) {
        print("Error in discovery callback:", e);
      }
    });
  }

  public stop(): void {
    if (this.socket) {
      try {
        this.socket.close(null);
      } catch (e) {
        // Ignore
      }
      this.socket = null;
    }
  }
}
