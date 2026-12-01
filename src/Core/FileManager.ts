import Gio from "@girs/gio-2.0";
import GLib from "gi://GLib";

export interface FileHistory {
  name: string;
  path: string;
  size: number;
  type: string;
}

export class FileManager {
  private root: string;

  constructor() {


    
    const downloads =
      GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOWNLOAD) ??
      GLib.get_home_dir();

      

    this.root = `${downloads}/SendMe`;

    this.createFolders();
  }

  private createFolders() {
    ["", "/Pictures", "/Videos", "/Audio", "/Other"].forEach((folder) => {
      GLib.mkdir_with_parents(this.root + folder, 0o755);
    });
  }

  private folderForMime(mime: string) {
    if (mime.startsWith("image/")) return "Pictures";

    if (mime.startsWith("video/")) return "Videos";

    if (mime.startsWith("audio/")) return "Audio";

    return "Other";
  }

  saveFileStream(
    name: string,
    mime: string,
    input: Gio.InputStream,
    size: number
): string {

    const folder = this.folderForMime(mime);

    const path =
        `${this.root}/${folder}/${name}`;


    const file =
        Gio.File.new_for_path(path);


    const output =
        file.replace(
            null,
            false,
            Gio.FileCreateFlags.NONE,
            null
        );


    let received = 0;


    while(received < size) {


        const chunk =
            input.read_bytes(
                Math.min(
                    64 * 1024,
                    size - received
                ),
                null
            );


        const bytes =
            chunk.toArray();


        if(bytes.length === 0)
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

  

  getHistory(): FileHistory[] {
    const result: FileHistory[] = [];

    ["Pictures", "Videos", "Audio", "Other"].forEach((folder) => {
      const dir = Gio.File.new_for_path(`${this.root}/${folder}`);

      const iter = dir.enumerate_children(
        "standard::*",
        Gio.FileQueryInfoFlags.NONE,
        null,
      );

      let info;

      while ((info = iter.next_file(null))) {
        result.push({
          name: info.get_name(),

          path: `${this.root}/${folder}/${info.get_name()}`,

          size: info.get_size(),

          type: folder,
        });
      }
    });

    return result;
  }
}