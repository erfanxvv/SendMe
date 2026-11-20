// Core/PairManager.ts

import { PairedDevice } from "./devicestype";
import { SettingsStore } from "./settings-store";

export { PairedDevice };

export class PairManager {
  private pairedDevices: PairedDevice[] = [];
  private activeDevice: PairedDevice | null = null;
  constructor(private readonly settings: SettingsStore) {
    this.loadDevices();
  }

  setActiveDevice(device: PairedDevice): void {
    this.activeDevice = device;
  }

  getDevice(): PairedDevice | null {
    return this.activeDevice;
  }

  loadDevices(): void {
    try {
      const data = this.settings.pairedDevices;
      const devices = JSON.parse(data);

      if (!Array.isArray(devices)) {
        throw new Error("Invalid device list");
      }

      this.pairedDevices = devices.filter(
        (device): device is PairedDevice =>
          typeof device.id === "string" &&
          typeof device.name === "string" &&
          typeof device.ip === "string" &&
          typeof device.os === "string" &&
          typeof device.lastSeen === "number",
      );

      print(`Loaded ${this.pairedDevices.length} paired devices`);
    } catch (error) {
      print(`Failed to load paired devices: ${error}`);
      this.pairedDevices = [];
    }
  }

  private saveDevices(): void {
    this.settings.pairedDevices = JSON.stringify(this.pairedDevices);
  }

  getDevices(): PairedDevice[] {
    return [...this.pairedDevices];
  }

  getDeviceById(id: string): PairedDevice | null {
    return this.pairedDevices.find((device) => device.id === id) ?? null;
  }

  isPaired(id: string): boolean {
    return this.getDeviceById(id) !== null;
  }

  addDevice(device: PairedDevice): void {
    const existing = this.getDeviceById(device.id);

    if (existing) {
      this.updateDevice(device);
      return;
    }

    this.pairedDevices.push(device);
    this.saveDevices();

    print(`Device paired: ${device.name}`);
  }

  updateDevice(device: PairedDevice): void {
    const index = this.pairedDevices.findIndex((item) => item.id === device.id);

    if (index === -1) return;

    this.pairedDevices[index] = {
      ...this.pairedDevices[index],
      ...device,
    };

    this.saveDevices();
  }

  removeDevice(id: string): void {
    this.pairedDevices = this.pairedDevices.filter(
      (device) => device.id !== id,
    );

    this.saveDevices();
  }

  clear(): void {
    this.pairedDevices = [];
    this.saveDevices();
  }
}
