import Gio from "gi://Gio?version=2.0";
import GLib from "gi://GLib?version=2.0";
import { assetPath } from "./paths";
 
export interface TrayOptions {
  iconPath: string; // absolute path to your .png
  title: string;
  onOpen: () => void;
  onRefresh: () => void;
  onExit: () => void;
}

const SNI_XML = `
<node><interface name="org.kde.StatusNotifierItem">
  <property name="Category" type="s" access="read"/>
  <property name="Id" type="s" access="read"/>
  <property name="Title" type="s" access="read"/>
  <property name="Status" type="s" access="read"/>
  <property name="WindowId" type="u" access="read"/>
  <property name="IconName" type="s" access="read"/>
  <property name="IconThemePath" type="s" access="read"/>
  <property name="Menu" type="o" access="read"/>
  <property name="ItemIsMenu" type="b" access="read"/>
  <method name="Activate"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
  <method name="SecondaryActivate"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
  <method name="ContextMenu"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
  <method name="Scroll"><arg type="i" direction="in"/><arg type="s" direction="in"/></method>
  <signal name="NewIcon"/>
  <signal name="NewStatus"><arg type="s"/></signal>
</interface></node>`;

const MENU_XML = `
<node><interface name="com.canonical.dbusmenu">
  <method name="GetLayout">
    <arg type="i" direction="in" name="parentId"/>
    <arg type="i" direction="in" name="recursionDepth"/>
    <arg type="as" direction="in" name="propertyNames"/>
    <arg type="u" direction="out" name="revision"/>
    <arg type="(ia{sv}av)" direction="out" name="layout"/>
  </method>
  <method name="Event">
    <arg type="i" direction="in" name="id"/>
    <arg type="s" direction="in" name="eventId"/>
    <arg type="v" direction="in" name="data"/>
    <arg type="u" direction="in" name="timestamp"/>
  </method>
  <method name="AboutToShow">
    <arg type="i" direction="in" name="id"/>
    <arg type="b" direction="out" name="needUpdate"/>
  </method>
  <property name="Version" type="u" access="read"/>
  <property name="TextDirection" type="s" access="read"/>
  <property name="Status" type="s" access="read"/>
  <signal name="LayoutUpdated"><arg type="u" name="revision"/><arg type="i" name="parent"/></signal>
</interface></node>`;

export class TrayIcon {
  private opts: TrayOptions;
  private ownerId = 0;
  private sniExport: Gio.DBusExportedObject | null = null;
  private menuExport: Gio.DBusExportedObject | null = null;

  private readonly items = [
    { id: 1, label: "Open", action: () => this.opts.onOpen() },
    { id: 2, label: "Refresh", action: () => this.opts.onRefresh() },
    { id: 3, label: "Exit", action: () => this.opts.onExit() },
  ];

  constructor(opts: TrayOptions) {
    this.opts = opts;
  }

  public start(): void {
    const busName = "com.nearby.sendme.app.Tray";

    this.ownerId = Gio.bus_own_name(
      Gio.BusType.SESSION,
      busName,
      Gio.BusNameOwnerFlags.NONE,
      (connection: Gio.DBusConnection) => this.exportObjects(connection),
      (connection: Gio.DBusConnection) => this.register(connection, busName),
      () => console.warn("Tray: could not own bus name"),
    );
  }

  public stop(): void {
    this.sniExport?.unexport();
    this.menuExport?.unexport();
    if (this.ownerId) Gio.bus_unown_name(this.ownerId);
    this.ownerId = 0;
  }

  private exportObjects(connection: Gio.DBusConnection): void {
    const dir = GLib.path_get_dirname(this.opts.iconPath);
    // const base = GLib.path_get_basename(this.opts.iconPath).replace(/\.png$/i, "");
    const base = assetPath("SendmeApp.png");
     

    const sni: any = {
      Category: "ApplicationStatus",
      Id: "sendme",
      Title: this.opts.title,
      Status: "Active",
      WindowId: 0,
      IconName: base,
      IconThemePath: dir,
      Menu: "/MenuBar",
      ItemIsMenu: false,
      Activate: () => this.opts.onOpen(), // left click
      SecondaryActivate: () => {},
      ContextMenu: () => {},
      Scroll: () => {},
    };

    const menu: any = {
      Version: 3,
      TextDirection: "ltr",
      Status: "normal",
      GetLayout: () => {
        const children = this.items.map(
          (i) =>
            new GLib.Variant("(ia{sv}av)", [
              i.id,
              {
                label: new GLib.Variant("s", i.label),
                enabled: new GLib.Variant("b", true),
                visible: new GLib.Variant("b", true),
              },
              [],
            ]),
        );

        return new GLib.Variant("(u(ia{sv}av))", [
          1,
          [0, { "children-display": new GLib.Variant("s", "submenu") }, children],
        ]);
      },
      Event: (id: number, eventId: string) => {
        if (eventId !== "clicked") return;
        this.items.find((i) => i.id === id)?.action();
      },
      AboutToShow: () => false,
    };

    this.sniExport = Gio.DBusExportedObject.wrapJSObject(SNI_XML, sni);
    this.sniExport.export(connection, "/StatusNotifierItem");

    this.menuExport = Gio.DBusExportedObject.wrapJSObject(MENU_XML, menu);
    this.menuExport.export(connection, "/MenuBar");
  }

  private register(connection: Gio.DBusConnection, busName: string): void {
    connection.call(
      "org.kde.StatusNotifierWatcher",
      "/StatusNotifierWatcher",
      "org.kde.StatusNotifierWatcher",
      "RegisterStatusNotifierItem",
      new GLib.Variant("(s)", [busName]),
      null,
      Gio.DBusCallFlags.NONE,
      -1,
      null,
      (source: Gio.DBusConnection, result: Gio.AsyncResult) => {
        try {
          source.call_finish(result);
          console.log("Tray icon registered");
        } catch (e) {
          console.warn("No StatusNotifierWatcher (tray unsupported):", e);
        }
      },
    );
  }
}