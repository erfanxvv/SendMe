import Gtk from "gi://Gtk";
import Adw from "@girs/adw-1";
import Gio from "gi://Gio";
import GLib from "@girs/glib-2.0";
import Gst from "gi://Gst?version=1.0";

import { TcpClient, MusicSong } from "../Core/TcpClient";

export class MusicPage {
  private tcpClient: TcpClient;

  private page!: Adw.PreferencesPage;
  private musicGroup!: Adw.PreferencesGroup;

  private songs: MusicSong[] = [];
  private songRows: Adw.ActionRow[] = [];

  private currentIndex = -1;

  private player: Gst.Element | null = null;
  private timerId = 0;

  private titleLabel!: Gtk.Label;
  private statusLabel!: Gtk.Label;
  private progressLabel!: Gtk.Label;
  private progressScale!: Gtk.Scale;
  private volumeScale!: Gtk.Scale;
  private coverPicture!: Gtk.Picture;
  private songListGroup!: Adw.PreferencesGroup;
  private playButton!: Gtk.Button;
  private stopButton!: Gtk.Button;
  private loadbutton!: Gtk.Button;
  private searchEntry!: Gtk.SearchEntry;
  private loadingSpinner!: Gtk.Spinner;

  private loaded = false;
  private loading = false;
  private updatingProgress = false;
  private playing = false;

  constructor(tcpClient: TcpClient) {
    this.tcpClient = tcpClient;

    try {
      Gst.init(null);

      this.player = Gst.ElementFactory.make(
        "playbin",
        "sendme-music-player"
      );

      if (!this.player) {
        throw new Error("Could not create GStreamer playbin");
      }

      this.player.set_property("volume", 0.8);
    } catch (error) {
      console.error("GStreamer initialization failed:", error);
    }
  }

  // ---------------- PAGE ----------------

 public createMusicPage(): Gtk.Widget {
  this.page = new Adw.PreferencesPage({
    title: "Music",
  });

  this.musicGroup = new Adw.PreferencesGroup({
    title: "Music Player",
    description: "Control music playback from your Android device",
  });

  this.songListGroup = new Adw.PreferencesGroup({
    title: "Music Library",
    description: "Search and play music from your phone",
  });

  

  this.page.add(this.musicGroup);
  this.page.add(this.songListGroup);
 

  this.createPlayerControls();

  this.statusLabel.set_text("Open Music to load songs");

  return this.page;
}

  // ---------------- PLAYER UI ----------------

  private createPlayerControls(): void {
    const playerBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 12,
      margin_top: 12,
      margin_bottom: 18,
      margin_start: 12,
      margin_end: 12,
    });

    // Search
    this.searchEntry = new Gtk.SearchEntry({
      placeholder_text: "Search songs, artists or albums...",
      hexpand: true,
      margin_start: 12,
      margin_end: 12,
      margin_top: 8,
      margin_bottom: 8,
    });

     this.songListGroup.add(this.searchEntry);

    this.searchEntry.connect("search-changed", () => {
      if (this.loaded) {
        this.renderSongs();
      }
    });

  

    // Current song header
    const header = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
    });

    this.coverPicture = new Gtk.Picture({
      width_request: 72,
      height_request: 72,
      can_shrink: true,
    });

    this.titleLabel = new Gtk.Label({
      label: "Nothing playing",
      xalign: 0,
      hexpand: true,
      wrap: true,
    });

    header.append(this.coverPicture);
    header.append(this.titleLabel);

    // Progress slider
    this.progressScale = Gtk.Scale.new_with_range(
      Gtk.Orientation.HORIZONTAL,
      0,
      100,
      1
    );

    this.progressScale.set_draw_value(false);
    this.progressScale.set_hexpand(true);

    this.progressScale.connect("value-changed", () => {
      if (this.updatingProgress || !this.player) {
        return;
      }

      if (this.currentIndex < 0) {
        return;
      }

      const seconds = this.progressScale.get_value();

      this.player.seek_simple(
        Gst.Format.TIME,
        Gst.SeekFlags.FLUSH | Gst.SeekFlags.KEY_UNIT,
        seconds * Gst.SECOND
      );
    });

    this.progressLabel = new Gtk.Label({
      label: "00:00 / 00:00",
      xalign: 0,
    });

    const progressBox = new Gtk.Box({
      orientation: Gtk.Orientation.VERTICAL,
      spacing: 4,
    });

    progressBox.append(this.progressScale);
    progressBox.append(this.progressLabel);

    // Playback buttons
    const controls = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 12,
      halign: Gtk.Align.CENTER,
    });

    const previousButton = new Gtk.Button({
      icon_name: "media-skip-backward-symbolic",
      tooltip_text: "Previous",
    });

    this.playButton = new Gtk.Button({
      icon_name: "media-playback-start-symbolic",
      tooltip_text: "Play",
      css_classes: ["suggested-action"],
    });


      this.loadbutton = new Gtk.Button({
      icon_name: "xsi-emblem-music-symbolic",
      tooltip_text: "Load",
     
    });



    

    this.stopButton = new Gtk.Button({
      icon_name: "media-playback-stop-symbolic",
      tooltip_text: "Stop",
    });

    const nextButton = new Gtk.Button({
      icon_name: "media-skip-forward-symbolic",
      tooltip_text: "Next",
    });

    previousButton.connect("clicked", () => {
      if (this.currentIndex > 0) {
        void this.playSong(this.currentIndex - 1);
      }
    });

    this.playButton.connect("clicked", () => {
      this.togglePlayback();
    });


     this.loadbutton.connect("clicked", () => {
      this.loadIfNeeded();
    });





    this.stopButton.connect("clicked", () => {
      this.stopPlayback();
    });

    nextButton.connect("clicked", () => {
      if (this.currentIndex + 1 < this.songs.length) {
        void this.playSong(this.currentIndex + 1);
      }
    });

    controls.append(previousButton);
    controls.append(this.playButton);
    controls.append(this.stopButton);
    controls.append(this.loadbutton);
    controls.append(nextButton);

    // Volume
    this.volumeScale = Gtk.Scale.new_with_range(
      Gtk.Orientation.HORIZONTAL,
      0,
      1,
      0.05
    );

    this.volumeScale.set_value(0.8);
    this.volumeScale.set_draw_value(false);
    this.volumeScale.set_hexpand(true);

    this.volumeScale.connect("value-changed", () => {
      this.player?.set_property(
        "volume",
        this.volumeScale.get_value()
      );
    });

    const volumeBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    volumeBox.append(
      new Gtk.Image({
        icon_name: "audio-volume-high-symbolic",
      })
    );

    volumeBox.append(this.volumeScale);

    // Loading status
    this.statusLabel = new Gtk.Label({
      label: "Loading music...",
      xalign: 0,
      hexpand: true,
      wrap: true,
    });

    this.loadingSpinner = new Gtk.Spinner({
      width_request: 20,
      height_request: 20,
    });

    const statusBox = new Gtk.Box({
      orientation: Gtk.Orientation.HORIZONTAL,
      spacing: 8,
    });

    statusBox.append(this.loadingSpinner);
    statusBox.append(this.statusLabel);

    // Assemble player
    playerBox.append(header);
    playerBox.append(progressBox);
    playerBox.append(controls);
    playerBox.append(volumeBox);
    playerBox.append(statusBox);

    this.musicGroup.add(playerBox);

    this.startPlayerTimer();
  }

  // ---------------- LAZY LOADING ----------------

  public async loadIfNeeded(force = false): Promise<void> {

     print("[Music] loadIfNeeded() called");

  if (this.loading) {
    print("[Music] Already loading");
    return;
  }

  if (this.loaded && !force) {
    print("[Music] Already loaded");
    return;
  }

  this.loading = true;
  this.loadingSpinner.start();
  this.statusLabel.set_text("Loading music library...");

  try {
    print("[Music] Requesting GET_MUSIC...");

    const songs = await this.tcpClient.getMusicList();

    print(`[Music] Received ${songs.length} songs`);

    this.songs = songs;
    this.loaded = true;

    this.renderSongs();

    this.statusLabel.set_text(`${songs.length} songs available`);
  } catch (error) {
    console.error("[Music] Loading failed:", error);
    this.statusLabel.set_text(`Could not load music: ${String(error)}`);
  } finally {
    this.loading = false;
    this.loadingSpinner.stop();
    print("[Music] Loading finished");
  }
    
    if (this.loading) {
      return;
    }

    if (this.loaded && !force) {
      return;
    }

    this.loading = true;
    this.loadingSpinner.start();
    this.statusLabel.set_text("Loading music library...");

    try {
      this.songs = await this.tcpClient.getMusicList();
      this.loaded = true;

      this.renderSongs();

      this.statusLabel.set_text(
        `${this.songs.length} songs available`
      );
    } catch (error) {
      console.error("Music loading failed:", error);

      this.statusLabel.set_text(
        `Could not load music: ${String(error)}`
      );
    } finally {
      this.loading = false;
      this.loadingSpinner.stop();
    }
  }

  // ---------------- MUSIC LIST ----------------

  private renderSongs(): void {
    // Remove only previously rendered song rows.
    for (const row of this.songRows) {
    this.songListGroup.remove(row);
    }

    this.songRows = [];

    const query = this.searchEntry
      .get_text()
      .trim()
      .toLowerCase();

    // Keep the original index for playback.
    const filteredSongs = this.songs
      .map((song, index) => ({ song, index }))
      .filter(({ song }) => {
        const searchableText = [
          song.title,
          song.artist,
          song.album,
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(query);
      });

    if (filteredSongs.length === 0) {
      const row = new Adw.ActionRow({
        title: query ? "No matching songs" : "No music found",
        subtitle: query
          ? "Try another search"
          : "Check the music library on your Android device",
      });

      this.songListGroup.add(row);
      this.songRows.push(row);

      return;
    }

    for (const item of filteredSongs) {
      const song = item.song;
      const index = item.index;

      const row = new Adw.ActionRow({
        title: song.title || "Unknown title",
        subtitle:
          `${song.artist || "Unknown artist"} • ` +
          `${this.formatDuration(song.duration)} • ` +
          `${this.formatSize(song.size)}`,
      });

      const phoneButton = new Gtk.Button({
        icon_name: "phone-symbolic",
        tooltip_text: "Play on phone",
        valign: Gtk.Align.CENTER,
        css_classes: ["flat"],
      });

      phoneButton.connect("clicked", () => {
        void this.playOnPhone(song);
      });

      const linuxButton = new Gtk.Button({
        icon_name: "media-playback-start-symbolic",
        tooltip_text: "Play on Linux",
        valign: Gtk.Align.CENTER,
        css_classes: ["flat"],
      });

      linuxButton.connect("clicked", () => {
        void this.playSong(index);
      });

      row.add_suffix(phoneButton);
      row.add_suffix(linuxButton);

    this.songListGroup.add(row);
      this.songRows.push(row);
    }
  }

  // ---------------- PHONE PLAYBACK ----------------

  private async playOnPhone(song: MusicSong): Promise<void> {
    try {
      await this.tcpClient.playMusicOnPhone(song.id);

      this.statusLabel.set_text(
        `Playback requested on phone: ${song.title}`
      );
    } catch (error) {
      console.error("Phone playback failed:", error);

      this.statusLabel.set_text(
        `Phone playback failed: ${String(error)}`
      );
    }
  }

  // ---------------- LINUX PLAYBACK ----------------

  private async playSong(index: number): Promise<void> {
    if (!this.player) {
      this.statusLabel.set_text("GStreamer is unavailable");
      return;
    }

    if (index < 0 || index >= this.songs.length) {
      return;
    }

    const song = this.songs[index];

    this.statusLabel.set_text(
      `Downloading ${song.title}...`
    );

    try {
      const file = await this.tcpClient.downloadMusic(song.id);

      const uri = Gio.File
        .new_for_path(file.path)
        .get_uri();

      this.player.set_state(Gst.State.NULL);
      this.player.set_property("uri", uri);

      const result = this.player.set_state(Gst.State.PLAYING);

      if (result === Gst.StateChangeReturn.FAILURE) {
        throw new Error("GStreamer could not start playback");
      }

      this.currentIndex = index;
      this.playing = true;

      this.playButton.set_icon_name(
        "media-playback-pause-symbolic"
      );

      this.titleLabel.set_text(
        `${song.title}\n${song.artist || "Unknown artist"}`
      );

      this.statusLabel.set_text("Playing on Linux");

      this.progressScale.set_value(0);
      this.progressLabel.set_text("00:00 / 00:00");

      // Load album artwork.
      if (song.albumId > 0) {
        void this.loadCover(song.albumId);
      }
    } catch (error) {
      console.error("Playback error:", error);

      this.statusLabel.set_text(
        `Playback failed: ${String(error)}`
      );
    }
  }

  private async loadCover(albumId: number): Promise<void> {
    try {
      const cover = await this.tcpClient.downloadMusicCover(albumId);

      this.coverPicture.set_filename(cover.path);
    } catch (error) {
      console.warn("Album artwork unavailable:", error);
    }
  }

  private togglePlayback(): void {
    if (!this.player || this.currentIndex < 0) {
      return;
    }

    if (this.playing) {
      this.player.set_state(Gst.State.PAUSED);
      this.playing = false;

      this.playButton.set_icon_name(
        "media-playback-start-symbolic"
      );
    } else {
      this.player.set_state(Gst.State.PLAYING);
      this.playing = true;

      this.playButton.set_icon_name(
        "media-playback-pause-symbolic"
      );
    }
  }

  private stopPlayback(): void {
    if (!this.player) {
      return;
    }

    this.player.set_state(Gst.State.NULL);

    this.playing = false;
    this.currentIndex = -1;

    this.playButton.set_icon_name(
      "media-playback-start-symbolic"
    );

    this.titleLabel.set_text("Nothing playing");
    this.progressScale.set_value(0);
    this.progressLabel.set_text("00:00 / 00:00");

    this.statusLabel.set_text("Playback stopped");
  }

  // ---------------- GSTREAMER TIMER ----------------

  private startPlayerTimer(): void {
    this.timerId = GLib.timeout_add(
      GLib.PRIORITY_DEFAULT,
      500,
      () => {
        this.updateProgress();
        this.checkPlayerMessages();

        return GLib.SOURCE_CONTINUE;
      }
    );
  }

  private updateProgress(): void {
    if (!this.player || this.currentIndex < 0) {
      return;
    }

    const [positionOk, position] =
      this.player.query_position(Gst.Format.TIME);

    const [durationOk, duration] =
      this.player.query_duration(Gst.Format.TIME);

    if (!positionOk || !durationOk) {
      return;
    }

    const positionSeconds = position / Gst.SECOND;
    const durationSeconds = duration / Gst.SECOND;

    this.updatingProgress = true;

    this.progressScale.set_range(
      0,
      Math.max(durationSeconds, 1)
    );

    this.progressScale.set_value(positionSeconds);

    this.progressLabel.set_text(
      `${this.formatDuration(positionSeconds * 1000)} / ` +
      `${this.formatDuration(durationSeconds * 1000)}`
    );

    this.updatingProgress = false;
  }

  private checkPlayerMessages(): void {
    if (!this.player) {
      return;
    }

    const bus = this.player.get_bus();

    if (!bus) {
      return;
    }

    const message = bus.pop_filtered(
      Gst.MessageType.ERROR | Gst.MessageType.EOS
    );

    if (!message) {
      return;
    }

    if (message.type === Gst.MessageType.EOS) {
      this.playing = false;

      this.playButton.set_icon_name(
        "media-playback-start-symbolic"
      );

      // Automatically play the next song.
      if (this.currentIndex + 1 < this.songs.length) {
        void this.playSong(this.currentIndex + 1);
      } else {
        this.statusLabel.set_text("Playlist finished");
      }
    } else if (message.type === Gst.MessageType.ERROR) {
      const [error] = message.parse_error();

      console.error("GStreamer error:", error);

      this.statusLabel.set_text(
        `Playback error: ${error.message}`
      );

      this.playing = false;

      this.playButton.set_icon_name(
        "media-playback-start-symbolic"
      );
    }
  }

  // ---------------- HELPERS ----------------

  private formatDuration(milliseconds: number): string {
    const totalSeconds = Math.floor(milliseconds / 1000);

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return (
      `${String(minutes).padStart(2, "0")}:` +
      `${String(seconds).padStart(2, "0")}`
    );
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // ---------------- CLEANUP ----------------

  public cleanup(): void {
    if (this.timerId !== 0) {
      GLib.source_remove(this.timerId);
      this.timerId = 0;
    }

    this.player?.set_state(Gst.State.NULL);
    this.player = null;
  }
}