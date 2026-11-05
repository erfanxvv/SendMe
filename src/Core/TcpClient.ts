import Gio from "@girs/gio-2.0";
import Notify from "@girs/notify-0.7";
import GLib from "@girs/glib-2.0";
import { FileManager } from "./FileManager";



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

export interface MusicFile {
  path: string;
  mimeType: string;
  size: number;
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

export class TcpClient {

  
  private static readonly COMMAND_PORT = 45456;
  private static readonly FILE_PORT = 45455;
  private static readonly BUFFER_SIZE = 64 * 1024;

  private static notifyInitialized = false;

  private fileService: Gio.SocketService | null = null;
  private device: DeviceInfo | null = null;

  private fileReceivedCallbacks: FileReceivedCallback[] = [];
  private transferErrorCallbacks: TransferErrorCallback[] = [];
  private fileManager: FileManager;

  constructor(device?: DeviceInfo) {
    if (device) {
      this.device = device;
    }

    this.fileManager = new FileManager();

    this.initializeNotifications();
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
    this.device = device;
  }

  public getDevice(): DeviceInfo | null {
    return this.device;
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
          this.handleIncomingConnection(connection);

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

  private handleIncomingConnection(connection: Gio.SocketConnection): void {
    try {
      const input = connection.get_input_stream();

      const fileCount = this.readInt(input);

      if (fileCount < 0 || fileCount > 10000) {
        throw new Error(`Invalid file count received: ${fileCount}`);
      }

      console.log(`Incoming transfer contains ${fileCount} file(s)`);

      for (let i = 0; i < fileCount; i++) {
        const name = this.readString(input);
        const mime = this.readString(input);
        const size = this.readLong(input);

        if (size < 0) {
          throw new Error(`Invalid file size for "${name}"`);
        }

        

        const receivedFile = this.saveReceivedFile(name, mime, input, size);

        console.log(`Received successfully: ${receivedFile.path}`);

        // Notify UI listeners.
        this.emitFileReceived(receivedFile);

        // Desktop notification.
        this.showFileReceivedNotification(receivedFile);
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
        console.warn("Error closing incoming connection:", error);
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
        body: `${file.name}\n` + `${GLib.format_size(file.size)}`,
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

  public async sendFiles(files: Gio.File[]): Promise<void> {
    if (!this.device) {
      throw new Error("No device set. Call setDevice() first.");
    }

    if (files.length === 0) {
      return;
    }

    let connection: Gio.SocketConnection | null = null;

    try {
      const client = new Gio.SocketClient();

      console.log(`CONNECTING TO ${this.device.ip}:${TcpClient.FILE_PORT}`);

      connection = await this.connectToHost(
        client,
        this.device.ip,
        TcpClient.FILE_PORT,
      );

      console.log(`CONNECTED TO ${this.device.ip}:${TcpClient.FILE_PORT}`);

      const output = connection.get_output_stream();

      console.log(`WRITING FILE COUNT: ${files.length}`);

      // Number of files
      this.writeInt(output, files.length);

      console.log(`FILE COUNT WRITTEN`);

      for (const file of files) {
        const info = file.query_info(
          "standard::size,standard::content-type",
          Gio.FileQueryInfoFlags.NONE,
          null,
        );

        const name = file.get_basename() ?? "unknown";
        const mime = info.get_content_type() ?? "application/octet-stream";

        const size = info.get_size();

        console.log(`Sending ${name} (${GLib.format_size(size)})`);

        // -------------------------
        // Metadata
        // -------------------------

        console.log(`WRITING NAME: ${name}`);

        this.writeString(output, name);

        console.log(`WRITING MIME: ${mime}`);

        this.writeString(output, mime);

        console.log(`WRITING SIZE: ${size}`);

        this.writeLong(output, size);

        console.log(`METADATA WRITTEN`);

        // -------------------------
        // File content
        // -------------------------

        console.log(`OPENING FILE: ${name}`);

        const input = file.read(null);

        console.log(`FILE OPENED: ${name}`);

        try {
          let remaining = size;
          let sent = 0;

          while (remaining > 0) {
            const chunkSize = Math.min(TcpClient.BUFFER_SIZE, remaining);

            console.log(
              `READING ${chunkSize} BYTES | sent=${sent} remaining=${remaining}`,
            );

            const bytes = input.read_bytes(chunkSize, null);

            console.log(`READ RETURNED`);

            const data = bytes.get_data();

            console.log(`DATA LENGTH: ${data ? data.length : "null"}`);

            if (!data || data.length === 0) {
              throw new Error(`Unexpected end of file while reading "${name}"`);
            }

            console.log(`WRITING ${data.length} BYTES`);

            output.write_all(data, null);

            console.log(`WRITE RETURNED`);

            sent += data.length;
            remaining -= data.length;

            console.log(`PROGRESS: ${sent}/${size}`);
          }
        } finally {
          console.log(`CLOSING INPUT: ${name}`);

          input.close(null);

          console.log(`INPUT CLOSED: ${name}`);
        }

        console.log(`Finished sending ${name}`);
      }

      console.log("All files sent successfully");
    } catch (error) {
      console.error("Failed to send files:", error);

      throw error;
    } finally {
      if (connection) {
        try {
          console.log("CLOSING TCP CONNECTION");

          connection.close(null);

          console.log("TCP CONNECTION CLOSED");
        } catch (error) {
          console.warn("Error closing send connection:", error);
        }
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
      null
    );

    const input = connection.get_input_stream();
    const output = connection.get_output_stream();

    this.writeBytes(
      output,
      new TextEncoder().encode(command + "\n")
    );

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
          reject(
            new Error(`Connection failed (${ip}:${port}): ${error}`)
          );
        }
      }
    );
  });
}

private async readLineAsync(
  input: Gio.InputStream
): Promise<string> {
  const result: number[] = [];

  while (result.length < 1024 * 1024) {
    const bytes = await this.readBytesAsync(input, 1);

    if (bytes.length === 0 || bytes[0] === 10) {
      break;
    }

    result.push(bytes[0]);
  }

  if (result.length >= 1024 * 1024) {
    throw new Error("Response header is too large");
  }

  return new TextDecoder().decode(
    new Uint8Array(result)
  ).replace(/\r$/, "");
}


private readBytesAsync(
  input: Gio.InputStream,
  size: number
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    input.read_bytes_async(
      size,
      GLib.PRIORITY_DEFAULT,
      null,
      (source: Gio.InputStream, result: Gio.AsyncResult) => {
        try {
          const bytes = source.read_bytes_finish(result);
          resolve(bytes.get_data());
        } catch (error) {
          reject(error);
        }
      }
    );
  });
}


private writeBytes(
  output: Gio.OutputStream,
  data: Uint8Array
): void {
  output.write_all(data, null);
}

private writeBytesAsync(
  output: Gio.OutputStream,
  data: Uint8Array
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
      }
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
    `cover-${albumId}`
  );
}

private async downloadMusicResource(
  command: string,
  filename: string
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
      TcpClient.COMMAND_PORT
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
  expectedSize: number
): Promise<Uint8Array> {
  const result = new Uint8Array(expectedSize);
  let offset = 0;

  while (offset < expectedSize) {
    const chunkSize = Math.min(
      64 * 1024,
      expectedSize - offset
    );

    const chunk = await this.readBytesAsync(
      input,
      chunkSize
    );

    if (chunk.length === 0) {
      throw new Error(
        `Incomplete stream: ${offset}/${expectedSize} bytes`
      );
    }

    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result;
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
}
