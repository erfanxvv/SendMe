import Gtk from "gi://Gtk";
import Adw from "@girs/adw-1";

export class MusicPage {
      public createMusicPage(): Gtk.Widget {
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
          title: 'Shared Music Library',
          description: 'Audio tracks ready to stream or send',
        });
    
        const song1 = new Adw.ActionRow({
          title: 'Synthwave Beats - Track 01',
          subtitle: '3.4 MB • MP3',
        });
        const playButton1 = new Gtk.Button({
          icon_name: 'media-playback-start-symbolic',
          valign: Gtk.Align.CENTER,
          css_classes: ['flat'],
        });
        song1.add_suffix(playButton1);
    
        const song2 = new Adw.ActionRow({
          title: 'Lo-Fi Chill Ambient',
          subtitle: '5.1 MB • FLAC',
        });
        const playButton2 = new Gtk.Button({
          icon_name: 'media-playback-start-symbolic',
          valign: Gtk.Align.CENTER,
          css_classes: ['flat'],
        });
        song2.add_suffix(playButton2);
    
        group.add(song1);
        group.add(song2);
        page.add(group);
    
        return page;
      }
}