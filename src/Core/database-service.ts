import GLib from "gi://GLib?version=2.0";
import Gio from "gi://Gio?version=2.0";

type SqlValue = string | number | boolean | null;

export interface TransferRecord {
  id?: number;
  file_name: string;
  file_path: string;
  device_name: string;
  direction: "send" | "receive";
  status: "pending" | "done" | "failed";
  created_at?: string;
}

declare const imports: any;

export class DatabaseService {
  private db: any = null;
  private readonly dbPath: string;

  constructor(appName = "sendme") {
    const dataDir = GLib.build_filenamev([GLib.get_user_data_dir(), appName]);

    if (!GLib.file_test(dataDir, GLib.FileTest.IS_DIR)) {
      GLib.mkdir_with_parents(dataDir, 0o755);
    }

    this.dbPath = GLib.build_filenamev([dataDir, "sendme.db"]);
  }

  init(): void {
    const GioSqlite = imports.gi.Gda;
    GioSqlite.init();

    this.db = GioSqlite.Connection.open_from_string(
      "SQLite",
      `DB_DIR=${GLib.path_get_dirname(this.dbPath)};DB_NAME=${GLib.path_get_basename(this.dbPath)}`,
      null,
      GioSqlite.ConnectionOptions.NONE,
    );

    this.createTables();
  }

  private createTables(): void {
    this.run(`
      CREATE TABLE IF NOT EXISTS transfers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_name TEXT NOT NULL,
        file_path TEXT NOT NULL,
        device_name TEXT NOT NULL,
        direction TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    this.run(`
      CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        ip_address TEXT,
        platform TEXT,
        last_seen TEXT,
        is_paired INTEGER NOT NULL DEFAULT 0
      )
    `);
  }

  run(sql: string, _params: SqlValue[] = []): void {
    if (!this.db) {
      throw new Error("Database is not initialized");
    }

    this.db.execute_non_select_command(sql, null);
  }

  getOne<T>(sql: string, _params: SqlValue[] = []): T | null {
    if (!this.db) {
      throw new Error("Database is not initialized");
    }

    const model = this.db.execute_select_command(sql, null);
    if (!model || model.get_n_rows() === 0) {
      return null;
    }

    return this.modelRowToObject(model, 0) as T;
  }

  getAll<T>(sql: string, _params: SqlValue[] = []): T[] {
    if (!this.db) {
      throw new Error("Database is not initialized");
    }

    const model = this.db.execute_select_command(sql, null);
    const rows: T[] = [];

    if (!model) {
      return rows;
    }

    for (let i = 0; i < model.get_n_rows(); i++) {
      rows.push(this.modelRowToObject(model, i) as T);
    }

    return rows;
  }

  insertTransfer(record: TransferRecord): void {
    const esc = (value: string) => value.replace(/'/g, "''");

    this.run(`
      INSERT INTO transfers (file_name, file_path, device_name, direction, status)
      VALUES (
        '${esc(record.file_name)}',
        '${esc(record.file_path)}',
        '${esc(record.device_name)}',
        '${esc(record.direction)}',
        '${esc(record.status)}'
      )
    `);
  }

  updateTransferStatus(id: number, status: TransferRecord["status"]): void {
    this.run(`
      UPDATE transfers
      SET status='${status}'
      WHERE id=${id}
    `);
  }

  deleteTransfer(id: number): void {
    this.run(`
      DELETE FROM transfers
      WHERE id=${id}
    `);
  }

  getTransfers(): TransferRecord[] {
    return this.getAll<TransferRecord>(`
      SELECT id, file_name, file_path, device_name, direction, status, created_at
      FROM transfers
      ORDER BY id DESC
    `);
  }

  private modelRowToObject(
    model: any,
    rowIndex: number,
  ): Record<string, unknown> {
    const columns = model.get_n_columns();
    const row: Record<string, unknown> = {};

    for (let col = 0; col < columns; col++) {
      const name = model.get_column_name(col);
      const value = model.get_value_at(col, rowIndex);
      row[name] = value !== null ? value.stringify() : null;
    }

    return row;
  }
}
