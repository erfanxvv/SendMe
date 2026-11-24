import Gio from "@girs/gio-2.0";
import Notify from "@girs/notify-0.7";
import GLib from "@girs/glib-2.0";
import Gtk10 from "gi://Gtk?version=4.0";
import { FileManager } from "./FileManager";
import { assetPath } from "./paths";

export interface MusicSong {
  id: number;
  title: string;
  artist: string;
  album: string;
  albumId: number;
  duration: number;
  size: number;
  mimeType: string;
}

export interface PhoneRecentModel {
  id: number;
  who: string;
  phonenumber: string;
  status: number; // 1 misscall 2 incoming 3 outgoing
  date: Date;
}

export interface MusicFile {
  path: string;
  mimeType: string;
  size: number;
}

export interface TransferProgress {
  fileName: string;
  fileIndex: number;
  fileCount: number;
  fileSent: number;
  fileSize: number;
  totalSent: number;
  totalSize: number;
  percent: number;
  speed: number;
}

export interface SmsMessage {
  id: number;
  address: string;
  body: string;
  date: number;
  type: number;
  read: boolean;
}

export interface DeviceInfo {
  ip: string;
  name?: string;
}

export interface ReceivedFile {
  name: string;
  path: string;
  mime: string;
  size: number;
  receivedAt: number;
}

export type FileReceivedCallback = (file: ReceivedFile) => void;
export type TransferErrorCallback = (error: Error) => void;
export type TransferProgressCallback = (progress: TransferProgress) => void;

export interface DeviceEvent {
  type: "EVENT";
  event: string;
  data: Record<string, unknown>;
}

export type DeviceEventCallback = (event: DeviceEvent) => void;
export class TcpClient {
  private static readonly COMMAND_PORT = 45456;
  private static readonly FILE_PORT = 45455;
  private static readonly BUFFER_SIZE = 64 * 1024;
  private transferProgressCallbacks: TransferProgressCallback[] = [];
  private static notifyInitialized = false;

  private fileService: Gio.SocketService | null = null;
  private device: DeviceInfo | null = null;

  private fileReceivedCallbacks: FileReceivedCallback[] = [];
  private transferErrorCallbacks: TransferErrorCallback[] = [];
  private fileManager: FileManager;

  private sessionConnection: Gio.SocketConnection | null = null;
  private sessionRunning = false;
  private sessionStarting = false;

  private deviceEventCallbacks: DeviceEventCallback[] = [];

  constructor(device?: DeviceInfo) {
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

  private initializeNotifications(): void {
    if (!TcpClient.notifyInitialized) {
      Notify.init("SendMe");
      TcpClient.notifyInitialized = true;
    }
  }

  public setDevice(device: DeviceInfo): void {
    const changed = this.device?.ip !== device.ip;

    this.device = device;

    if (changed && this.sessionConnection) {
      try {
        this.sessionConnection.close(null);
      } catch {
        // The session loop will reconnect.
      }
    }

    if (!this.sessionRunning) {
      this.startSession();
    }
  }

  public getDevice(): DeviceInfo | null {
    return this.device;
  }

  public onDeviceEvent(callback: DeviceEventCallback): () => void {
    this.deviceEventCallbacks.push(callback);

    return () => {
      const index = this.deviceEventCallbacks.indexOf(callback);

      if (index >= 0) {
        this.deviceEventCallbacks.splice(index, 1);
      }
    };
  }

  private emitDeviceEvent(event: DeviceEvent): void {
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

  public startSession(): void {
    console.log(
      `startSession() called | running=${this.sessionRunning} starting=${this.sessionStarting} device=${this.device?.ip}`,
    );

    if (!this.device || this.sessionRunning || this.sessionStarting) {
      console.warn("Session start blocked");
      return;
    }

    this.sessionStarting = true;
    this.sessionRunning = true;

    void this.sessionLoop();
  }

  public stopSession(): void {
    this.sessionRunning = false;

    try {
      this.sessionConnection?.close(null);
    } catch (error) {
      console.warn("Session close error:", error);
    }

    this.sessionConnection = null;
  }

  private async sessionLoop(): Promise<void> {
    while (this.sessionRunning) {
      if (!this.device) {
        await this.delay(3000);
        continue;
      }

      let connection: Gio.SocketConnection | null = null;

      try {
        const deviceIp = this.device.ip;
        const client = new Gio.SocketClient();

        console.log(`Connecting event session to ${deviceIp}...`);

        connection = await this.connectToHost(
          client,
          deviceIp,
          TcpClient.COMMAND_PORT,
        );

        this.sessionConnection = connection;

        const input = connection.get_input_stream();
        const output = connection.get_output_stream();

        // Tell Android to keep this connection open.
        await this.writeBytesAsync(
          output,
          new TextEncoder().encode("SESSION\n"),
        );

        // Wait for Android's handshake.
        const readyLine = await this.readLineAsync(input);

        if (readyLine === null) {
          throw new Error("Android closed connection before handshake");
        }

        const ready = JSON.parse(readyLine);

        if (ready.type !== "SESSION_READY" || !ready.ok) {
          throw new Error("Invalid session handshake");
        }

        console.log("BIDIRECTIONAL SESSION CONNECTED");

        // Listen for Android events continuously.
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
              this.emitDeviceEvent(message as DeviceEvent);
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
          // Ignore close errors.
        }

        if (this.sessionConnection === connection) {
          this.sessionConnection = null;
        }
      }

      if (this.sessionRunning) {
        await this.delay(3000);
      }
    }

    this.sessionStarting = false;
    console.log("Event session stopped");
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
        resolve();
        return GLib.SOURCE_REMOVE;
      });
    });
  }

  // ============================================================
  // RECEIVE EVENTS
  // ============================================================

  public onFileReceived(callback: FileReceivedCallback): () => void {
    this.fileReceivedCallbacks.push(callback);

    // Return unsubscribe function
    return () => {
      const index = this.fileReceivedCallbacks.indexOf(callback);

      if (index >= 0) {
        this.fileReceivedCallbacks.splice(index, 1);
      }
    };
  }

  public onTransferProgress(callback: TransferProgressCallback): () => void {
    this.transferProgressCallbacks.push(callback);

    return () => {
      const index = this.transferProgressCallbacks.indexOf(callback);
      if (index >= 0) {
        this.transferProgressCallbacks.splice(index, 1);
      }
    };
  }

  private emitTransferProgress(progress: TransferProgress): void {
    for (const callback of [...this.transferProgressCallbacks]) {
      callback(progress);
    }
  }

  public onTransferError(callback: TransferErrorCallback): () => void {
    this.transferErrorCallbacks.push(callback);

    return () => {
      const index = this.transferErrorCallbacks.indexOf(callback);

      if (index >= 0) {
        this.transferErrorCallbacks.splice(index, 1);
      }
    };
  }

  private emitFileReceived(file: ReceivedFile): void {
    for (const callback of [...this.fileReceivedCallbacks]) {
      try {
        callback(file);
      } catch (error) {
        console.error("File received callback error:", error);
      }
    }
  }

  private emitTransferError(error: Error): void {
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

  public startFileServer(): void {
    if (this.fileService) {
      console.log("TCP file server is already running");
      return;
    }

    try {
      const service = new Gio.SocketService();

      service.add_inet_port(TcpClient.FILE_PORT, null);

      service.connect(
        "incoming",
        (_service: Gio.SocketService, connection: Gio.SocketConnection) => {
          console.log("Incoming TCP file connection");

          // Do not put receive logic in the UI.
          // TcpClient handles everything.
          void this.handleIncomingConnection(connection);

          return true;
        },
      );

      service.start();

      this.fileService = service;

      console.log(`TCP file server listening on port ${TcpClient.FILE_PORT}`);
    } catch (error) {
      console.error("Failed to start TCP file server:", error);
      throw error;
    }
  }

  public stopFileServer(): void {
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

  public isFileServerRunning(): boolean {
    return this.fileService !== null;
  }

  // ============================================================
  // INCOMING TRANSFER
  // ============================================================

  private async handleIncomingConnection(
    connection: Gio.SocketConnection,
  ): Promise<void> {
    try {
      const input = connection.get_input_stream();

      const fileCount = await this.readIntAsync(input);

      if (fileCount < 0 || fileCount > 10000) {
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
        const startTime = GLib.get_monotonic_time();

        // Show progress immediately, even before data arrives.
        this.emitTransferProgress({
          fileName: safeName,
          fileIndex: i + 1,
          fileCount,
          fileSent: 0,
          fileSize: size,
          totalSent: 0,
          totalSize: size,
          percent: size === 0 ? 100 : 0,
          speed: 0,
        });

        const filePath = await this.receiveFileWithProgress(
          safeName,
          mime,
          input,
          size,
          (received) => {
            const elapsed = Math.max(
              0.001,
              (GLib.get_monotonic_time() - startTime) / 1_000_000,
            );

            this.emitTransferProgress({
              fileName: safeName,
              fileIndex: i + 1,
              fileCount,
              fileSent: received,
              fileSize: size,
              totalSent: received,
              totalSize: size,
              percent: size > 0 ? (received / size) * 100 : 100,
              speed: received / elapsed,
            });
          },
        );

        const receivedFile: ReceivedFile = {
          name: safeName,
          path: filePath,
          mime,
          size,
          receivedAt: Date.now(),
        };

        this.emitFileReceived(receivedFile);
        this.showFileReceivedNotification(receivedFile);

        console.log(`Received successfully: ${filePath}`);
      }

      console.log("Incoming transfer finished");
    } catch (error) {
      const normalizedError =
        error instanceof Error ? error : new Error(String(error));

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

  private async receiveFileWithProgress(
    name: string,
    mime: string,
    input: Gio.InputStream,
    size: number,
    onProgress: (received: number) => void,
  ): Promise<string> {
    // Reuse FileManager's folder logic without modifying it.
    const root = this.fileManager["root"] as string;
    const folder = this.fileManager["folderForMime"](mime) as string;

    const path = this.getUniqueFilePath(`${root}/${folder}`, name);
    const file = Gio.File.new_for_path(path);
    const output = file.replace(null, false, Gio.FileCreateFlags.NONE, null);

    let received = 0;
    let completed = false;
    let lastEmit = 0;

    try {
      while (received < size) {
        const chunkSize = Math.min(64 * 1024, size - received);

        // Async network read (copies the bytes; lets the UI repaint).
        const bytes = await this.readBytesAsync(input, chunkSize);

        if (bytes.length === 0) {
          throw new Error(`Incomplete file: ${name} (${received}/${size})`);
        }

        // Sync disk write (this is what keeps the file intact).
        output.write_all(bytes, null);

        received += bytes.length;

        // Throttle UI updates to ~10 per second.
        const now = GLib.get_monotonic_time();
        if (now - lastEmit > 100_000 || received === size) {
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
          // ignore
        }
      }
    }
  }

  // ============================================================
  // SAVE RECEIVED FILE
  // ============================================================

  private saveReceivedFile(
    originalName: string,
    mime: string,
    input: Gio.InputStream,
    size: number,
  ): ReceivedFile {
    const safeName = this.sanitizeFileName(originalName);

    const filePath = this.fileManager.saveFileStream(
      safeName,
      mime,
      input,
      size,
    );

    return {
      name: safeName,
      path: filePath,
      mime,
      size,
      receivedAt: Date.now(),
    };
  }

  private sanitizeFileName(name: string): string {
    // Prevent paths such as ../../something.
    const basename = GLib.path_get_basename(name);

    if (!basename || basename === "." || basename === "..") {
      return "received-file";
    }

    return basename.replace(/[\x00-\x1F\x7F]/g, "_");
  }

  private getUniqueFilePath(directory: string, fileName: string): string {
    const originalPath = GLib.build_filenamev([directory, fileName]);

    const originalFile = Gio.File.new_for_path(originalPath);

    if (!originalFile.query_exists(null)) {
      return originalPath;
    }

    const dotIndex = fileName.lastIndexOf(".");

    let baseName: string;
    let extension: string;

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

      const candidatePath = GLib.build_filenamev([directory, candidateName]);

      const candidate = Gio.File.new_for_path(candidatePath);

      if (!candidate.query_exists(null)) {
        return candidatePath;
      }

      counter++;
    }
  }

  // ============================================================
  // NOTIFICATION
  // ============================================================

  private showFileReceivedNotification(file: ReceivedFile): void {
    try {
      const notification = new Notify.Notification({
        summary: "File Received",
        body: `${file.name}\n${GLib.format_size(file.size)}`,
        icon_name: assetPath("SendmeApp.png"),
      });

      notification.add_action(
        "open",
        "Open Folder",
        () => {
          try {
            const directory = GLib.path_get_dirname(file.path);

            Gio.AppInfo.launch_default_for_uri(`file://${directory}`, null);
          } catch (error) {
            console.error("Failed to open download directory:", error);
          }
        },
        null,
      );

      notification.show();
    } catch (error) {
      console.error("Failed to show notification:", error);
    }
  }

  // ============================================================
  // SEND FILES
  // ============================================================

  public async sendFiles(
    files: Gio.File[],
    onProgress?: (progress: TransferProgress) => void,
  ): Promise<void> {
    if (!this.device) {
      throw new Error("No device set. Call setDevice() first.");
    }

    if (files.length === 0) return;

    let connection: Gio.SocketConnection | null = null;

    try {
      // Read metadata before opening the connection.
      const fileMetadata = files.map((file) => {
        const info = file.query_info(
          "standard::size,standard::content-type,standard::type",
          Gio.FileQueryInfoFlags.NONE,
          null,
        );

        if (info.get_file_type() !== Gio.FileType.REGULAR) {
          throw new Error(
            `${file.get_basename() ?? "Unknown"} is not a regular file`,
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
          size,
        };
      });

      const totalSize = fileMetadata.reduce(
        (total, item) => total + item.size,
        0,
      );

      if (!Number.isSafeInteger(totalSize)) {
        throw new Error("Total transfer size is too large");
      }

      const client = new Gio.SocketClient();

      connection = await this.connectToHost(
        client,
        this.device.ip,
        TcpClient.FILE_PORT,
      );

      const output = connection.get_output_stream();

      await this.writeIntAsync(output, files.length);

      let totalSent = 0;
      const startTime = GLib.get_monotonic_time();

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
              TcpClient.BUFFER_SIZE,
              item.size - fileSent,
            );

            const bytes = await this.readBytesAsync(input, chunkSize);

            if (bytes.length === 0) {
              throw new Error(
                `File ended unexpectedly: ${item.name} ` +
                  `(${fileSent}/${item.size} bytes)`,
              );
            }

            await this.writeAllAsync(output, bytes);

            fileSent += bytes.length;
            totalSent += bytes.length;

            const elapsed = Math.max(
              0.001,
              (GLib.get_monotonic_time() - startTime) / 1_000_000,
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
              percent: totalSize > 0 ? (totalSent / totalSize) * 100 : 100,
              speed,
            });
          }
        } finally {
          input.close(null);
        }

        if (fileSent !== item.size) {
          throw new Error(
            `File size mismatch: ${item.name} ` + `(${fileSent}/${item.size})`,
          );
        }
      }

      // Final progress event.
      onProgress?.({
        fileName: fileMetadata[fileMetadata.length - 1].name,
        fileIndex: files.length,
        fileCount: files.length,
        fileSent: fileMetadata[fileMetadata.length - 1].size,
        fileSize: fileMetadata[fileMetadata.length - 1].size,
        totalSent,
        totalSize,
        percent: 100,
        speed:
          totalSent /
          Math.max(0.001, (GLib.get_monotonic_time() - startTime) / 1_000_000),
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

  public async getSmsList(): Promise<SmsMessage[]> {
    if (!this.device) {
      throw new Error("No device set. Call setDevice() first.");
    }

    const response = await this.sendCommand("GET_SMS");

    const json = JSON.parse(response);

    if (!json.ok) {
      throw new Error(json.error ?? "SMS request failed");
    }

    return json.messages as SmsMessage[];
  }

  public async sendCommand(command: string): Promise<string> {
    if (!this.device) {
      throw new Error("No device set. Call setDevice() first.");
    }

    let connection: Gio.SocketConnection | null = null;

    try {
      const client = new Gio.SocketClient();

      connection = client.connect_to_host(
        this.device.ip,
        TcpClient.COMMAND_PORT,
        null,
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
        // Ignore close errors.
      }
    }
  }

  // ============================================================
  // CONNECTION
  // ============================================================

  private connectToHost(
    client: Gio.SocketClient,
    ip: string,
    port: number,
  ): Promise<Gio.SocketConnection> {
    return new Promise((resolve, reject) => {
      client.connect_to_host_async(
        ip,
        port,
        null,
        (source: Gio.SocketClient, result: Gio.AsyncResult) => {
          try {
            resolve(source.connect_to_host_finish(result));
          } catch (error) {
            reject(new Error(`Connection failed (${ip}:${port}): ${error}`));
          }
        },
      );
    });
  }

  private async readLineAsync(input: Gio.InputStream): Promise<string | null> {
    const result: number[] = [];

    while (result.length < 1024 * 1024) {
      const bytes = await this.readBytesAsync(input, 1);

      // Actual EOF
      if (bytes.length === 0) {
        return result.length > 0
          ? new TextDecoder().decode(new Uint8Array(result)).replace(/\r$/, "")
          : null;
      }

      // Newline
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

  private readBytesAsync(
    input: Gio.InputStream,
    size: number,
  ): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      input.read_bytes_async(
        size,
        GLib.PRIORITY_DEFAULT,
        null,
        (source: Gio.InputStream, result: Gio.AsyncResult) => {
          try {
            const bytes = source.read_bytes_finish(result);
            // copy out of GLib.Bytes memory
            resolve(new Uint8Array(bytes.toArray()));
          } catch (error) {
            reject(error);
          }
        },
      );
    });
  }

  private writeBytes(output: Gio.OutputStream, data: Uint8Array): void {
    output.write_all(data, null);
  }

  private writeBytesAsync(
    output: Gio.OutputStream,
    data: Uint8Array,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      output.write_all_async(
        data,
        GLib.PRIORITY_DEFAULT,
        null,
        (source: Gio.OutputStream, result: Gio.AsyncResult) => {
          try {
            source.write_all_finish(result);
            resolve();
          } catch (error) {
            reject(error);
          }
        },
      );
    });
  }

  // ============================================================
  // BINARY PROTOCOL
  // ============================================================

  private readExact(input: Gio.InputStream, size: number): Uint8Array {
    const result = new Uint8Array(size);

    let totalRead = 0;

    while (totalRead < size) {
      const bytes = input.read_bytes(size - totalRead, null);

      const data = bytes.get_data();

      if (!data || data.length === 0) {
        throw new Error(`Unexpected end of stream ` + `(${totalRead}/${size})`);
      }

      result.set(data, totalRead);

      totalRead += data.length;
    }

    return result;
  }

  private readInt(input: Gio.InputStream): number {
    const data = this.readExact(input, 4);

    return new DataView(data.buffer, data.byteOffset, data.byteLength).getInt32(
      0,
      false,
    );
  }

  private readLong(input: Gio.InputStream): number {
    const data = this.readExact(input, 8);

    const value = new DataView(
      data.buffer,
      data.byteOffset,
      data.byteLength,
    ).getBigInt64(0, false);

    const number = Number(value);

    if (!Number.isSafeInteger(number)) {
      throw new Error(`File size is too large: ${value}`);
    }

    return number;
  }

  private readString(input: Gio.InputStream): string {
    const length = this.readInt(input);

    if (length < 0 || length > 1024 * 1024) {
      throw new Error(`Invalid string length: ${length}`);
    }

    const data = this.readExact(input, length);

    return new TextDecoder().decode(data);
  }

  private readLine(input: Gio.InputStream): string {
    const result: number[] = [];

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

  private writeInt(output: Gio.OutputStream, value: number): void {
    const buffer = new ArrayBuffer(4);

    new DataView(buffer).setInt32(0, value, false);

    output.write_all(new Uint8Array(buffer), null);
  }

  private writeLong(output: Gio.OutputStream, value: number): void {
    const buffer = new ArrayBuffer(8);

    new DataView(buffer).setBigInt64(0, BigInt(value), false);

    output.write_all(new Uint8Array(buffer), null);
  }

  private writeString(output: Gio.OutputStream, value: string): void {
    const data = new TextEncoder().encode(value);

    this.writeInt(output, data.length);

    output.write_all(data, null);
  }

  // Phone

  public async PhoneRecent(): Promise<PhoneRecentModel[]> {
    const response = await this.sendCommand("GET_RECENTS");
    const json = JSON.parse(response);

    if (!json.ok) {
      throw new Error(json.error ?? "Failed to get recents list");
    }

    return json.recents as PhoneRecentModel[];
  }

  // ---------------- MUSIC ----------------

  public async getMusicList(): Promise<MusicSong[]> {
    const response = await this.sendCommand("GET_MUSIC");
    const json = JSON.parse(response);

    if (!json.ok) {
      throw new Error(json.error ?? "Failed to get music list");
    }

    return json.songs as MusicSong[];
  }

  public async playMusicOnPhone(id: number): Promise<void> {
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
  public async downloadMusic(id: number): Promise<MusicFile> {
    return this.downloadMusicResource(`STREAM_MUSIC ${id}`, `song-${id}`);
  }

  /**
   * Downloads album artwork into a temporary image file.
   */
  public async downloadMusicCover(albumId: number): Promise<MusicFile> {
    return this.downloadMusicResource(
      `STREAM_COVER ${albumId}`,
      `cover-${albumId}`,
    );
  }

  private async downloadMusicResource(
    command: string,
    filename: string,
  ): Promise<MusicFile> {
    if (!this.device) {
      throw new Error("No device connected");
    }

    let connection: Gio.SocketConnection | null = null;

    try {
      const client = new Gio.SocketClient();

      connection = await this.connectToHost(
        client,
        this.device.ip,
        TcpClient.COMMAND_PORT,
      );

      const input = connection.get_input_stream();
      const output = connection.get_output_stream();

      await this.writeBytesAsync(
        output,
        new TextEncoder().encode(command + "\n"),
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

      if (
        !Number.isSafeInteger(size) ||
        size <= 0 ||
        size > 512 * 1024 * 1024
      ) {
        throw new Error("Invalid or unsupported stream size");
      }

      // Then read exactly the binary payload size.
      const data = await this.readBinaryPayload(input, size);

      const extension = this.getMusicExtension(mimeType);
      const path = GLib.build_filenamev([
        GLib.get_tmp_dir(),
        `sendme-${filename}-${Date.now()}.${extension}`,
      ]);

      GLib.file_set_contents(path, data);

      return {
        path,
        mimeType,
        size,
      };
    } finally {
      try {
        connection?.close(null);
      } catch {
        // Ignore close errors.
      }
    }
  }

  private async readBinaryPayload(
    input: Gio.InputStream,
    expectedSize: number,
  ): Promise<Uint8Array> {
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

  private readFileAsync(file: Gio.File): Promise<Gio.FileInputStream> {
    return new Promise((resolve, reject) => {
      file.read_async(
        GLib.PRIORITY_DEFAULT,
        null,
        (source: Gio.File, result: Gio.AsyncResult) => {
          try {
            resolve(source.read_finish(result));
          } catch (error) {
            reject(error);
          }
        },
      );
    });
  }

  private writeAllAsync(
    output: Gio.OutputStream,
    data: Uint8Array,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      output.write_all_async(
        data,
        GLib.PRIORITY_DEFAULT,
        null,
        (source: Gio.OutputStream, result: Gio.AsyncResult) => {
          try {
            source.write_all_finish(result);
            resolve();
          } catch (error) {
            reject(error);
          }
        },
      );
    });
  }

  private async writeIntAsync(
    output: Gio.OutputStream,
    value: number,
  ): Promise<void> {
    const buffer = new ArrayBuffer(4);
    new DataView(buffer).setInt32(0, value, false);
    await this.writeAllAsync(output, new Uint8Array(buffer));
  }

  private async writeLongAsync(
    output: Gio.OutputStream,
    value: number,
  ): Promise<void> {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new Error(`Invalid file size: ${value}`);
    }

    const buffer = new ArrayBuffer(8);
    new DataView(buffer).setBigInt64(0, BigInt(value), false);
    await this.writeAllAsync(output, new Uint8Array(buffer));
  }

  private async writeStringAsync(
    output: Gio.OutputStream,
    value: string,
  ): Promise<void> {
    const data = new TextEncoder().encode(value);

    if (data.length > 1024 * 1024) {
      throw new Error("File metadata string is too large");
    }

    await this.writeIntAsync(output, data.length);
    await this.writeAllAsync(output, data);
  }

  private getMusicExtension(mimeType: string): string {
    const extensions: Record<string, string> = {
      "audio/mpeg": "mp3",
      "audio/mp4": "m4a",
      "audio/aac": "aac",
      "audio/flac": "flac",
      "audio/ogg": "ogg",
      "audio/opus": "opus",
      "audio/wav": "wav",
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    return extensions[mimeType] ?? "bin";
  }

  private async readExactAsync(
    input: Gio.InputStream,
    size: number,
  ): Promise<Uint8Array> {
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

  private async readIntAsync(input: Gio.InputStream): Promise<number> {
    const data = await this.readExactAsync(input, 4);

    return new DataView(data.buffer, data.byteOffset, data.byteLength).getInt32(
      0,
      false,
    );
  }

  private async readLongAsync(input: Gio.InputStream): Promise<number> {
    const data = await this.readExactAsync(input, 8);

    const value = new DataView(
      data.buffer,
      data.byteOffset,
      data.byteLength,
    ).getBigInt64(0, false);

    const number = Number(value);

    if (!Number.isSafeInteger(number) || number < 0) {
      throw new Error(`Invalid file size: ${value}`);
    }

    return number;
  }

  private async readStringAsync(input: Gio.InputStream): Promise<string> {
    const length = await this.readIntAsync(input);

    if (length < 0 || length > 1024 * 1024) {
      throw new Error(`Invalid string length: ${length}`);
    }

    const data = await this.readExactAsync(input, length);

    return new TextDecoder().decode(data);
  }
}
