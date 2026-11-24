import Gio from "@girs/gio-2.0";

export type CameraFrameCallback = (jpeg: Uint8Array) => void;

export class CameraStreamClient {
  private connection: Gio.SocketConnection | null = null;
  private cancellable: Gio.Cancellable | null = null;
  private running = false;

  private previewCallback?: CameraFrameCallback;
  private captureCallback?: CameraFrameCallback;

  private static readonly PORT = 45457;
  private static readonly MAX_FRAME_SIZE = 15 * 1024 * 1024;

  public onPreview(callback: CameraFrameCallback): void {
    this.previewCallback = callback;
  }

  public onCapture(callback: CameraFrameCallback): void {
    this.captureCallback = callback;
  }

  public connect(ip: string): void {
    this.stop();
    this.running = true;
    this.cancellable = new Gio.Cancellable();

    void this.receiveLoop(ip);
  }

  public stop(): void {
    this.running = false;

    this.cancellable?.cancel();

    try {
      this.connection?.close(null);
    } catch {
      // Ignore close errors.
    }

    this.connection = null;
    this.cancellable = null;
  }

  private async receiveLoop(ip: string): Promise<void> {
    const cancellable = this.cancellable;

    if (!cancellable) return;

    try {
      const client = new Gio.SocketClient();

      const connection = await this.connectToHost(
        client,
        ip,
        CameraStreamClient.PORT,
        cancellable,
      );

      if (!this.running || cancellable.is_cancelled()) {
        connection.close(null);
        return;
      }

      this.connection = connection;

      console.log(`[CameraStream] Connected to ${ip}:${CameraStreamClient.PORT}`);

      const input = connection.get_input_stream();

      while (this.running && !cancellable.is_cancelled()) {
        // 1-byte type + 4-byte JPEG length
        const header = await this.readExact(input, 5, cancellable);

        if (header.length !== 5) {
          throw new Error("Invalid camera packet header");
        }

        const view = new DataView(
          header.buffer,
          header.byteOffset,
          header.byteLength,
        );

        const type = header[0];
        const size = view.getUint32(1, false);

        if (size <= 0 || size > CameraStreamClient.MAX_FRAME_SIZE) {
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
        // Ignore.
      }

      this.connection = null;

      if (this.cancellable === cancellable) {
        this.cancellable = null;
      }

      console.log("[CameraStream] Disconnected");
    }
  }

  private connectToHost(
    client: Gio.SocketClient,
    ip: string,
    port: number,
    cancellable: Gio.Cancellable,
  ): Promise<Gio.SocketConnection> {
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
        },
      );
    });
  }

  private async readExact(
    input: Gio.InputStream,
    size: number,
    cancellable: Gio.Cancellable,
  ): Promise<Uint8Array> {
    const result = new Uint8Array(size);
    let offset = 0;

    while (offset < size) {
      const chunk = await this.readBytes(
        input,
        size - offset,
        cancellable,
      );

      if (chunk.length === 0) {
        throw new Error(`Stream ended (${offset}/${size})`);
      }

      result.set(chunk, offset);
      offset += chunk.length;
    }

    return result;
  }

  private readBytes(
    input: Gio.InputStream,
    size: number,
    cancellable: Gio.Cancellable,
  ): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      input.read_bytes_async(
        size,
        Gio.PRIORITY_DEFAULT,
        cancellable,
        (source, result) => {
          try {
            const bytes = source.read_bytes_finish(result);
            resolve(new Uint8Array(bytes.toArray()));
          } catch (error) {
            reject(error);
          }
        },
      );
    });
  }
}