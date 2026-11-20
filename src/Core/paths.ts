import GLib from "gi://GLib?version=2.0";
import Gio from "gi://Gio?version=2.0";

// Resolves assets/<name> relative to the project root, wherever you launch from.
export function assetPath(name: string): string {
  const coreDir = Gio.File.new_for_uri(import.meta.url).get_parent()!;
  const root = coreDir.get_parent()!.get_path()!;
  return GLib.build_filenamev([root, "assets", name]);
}