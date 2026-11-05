import GLib from "gi://GLib";
import Gio from "gi://Gio?version=2.0";
import { PairedDevice } from "./devicestype"; // We'll create this

export { PairedDevice } from "./devicestype";

export class PairManager {
  private paired: PairedDevice | null = null;
  private readonly storageKey = "paired-device";

  setDevice(device: PairedDevice) {
    this.paired = device;
    print("Paired device:", JSON.stringify(device));
  }

  getDevice(): PairedDevice | null {
    return this.paired;
  }

  getIp(): string | null {
    return this.paired?.ip ?? null;
  }

  clear() {
    this.paired = null;
  }

  isConnected(): boolean {
    return this.paired !== null;
  }

  updateLastSeen() {
    if (this.paired) {
      this.paired.lastSeen = Date.now();
    }
  }
}