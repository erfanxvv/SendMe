import Gtk from "gi://Gtk";
import Adw from "@girs/adw-1";

export class CameraPage {
     public createCameraPage(): Gtk.Widget {
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
          title: 'Camera & Gallery Roll',
          description: 'Photos and screenshots ready to transfer',
        });
    
        const rowPhoto1 = new Adw.ActionRow({
          title: 'Screenshot_2026-07-21.png',
          subtitle: '1.2 MB • Today, 14:20',
        });
        rowPhoto1.add_prefix(new Gtk.Image({
          icon_name: 'image-x-generic-symbolic',
          pixel_size: 24,
        }));
    
        const rowPhoto2 = new Adw.ActionRow({
          title: 'IMG_48291.jpg',
          subtitle: '4.8 MB • Yesterday',
        });
        rowPhoto2.add_prefix(new Gtk.Image({
          icon_name: 'image-x-generic-symbolic',
          pixel_size: 24,
        }));
    
        group.add(rowPhoto1);
        group.add(rowPhoto2);
        page.add(group);
    
        return page;
      }
}