import Adw from "@girs/adw-1";
import Gtk from "gi://Gtk?version=4.0";
import { CallDialog } from "./call";

export class PhonePage {


  constructor(private readonly parentWindow: Gtk.Window) {}


 public createPhonePage(): Gtk.Widget {
    const page = new Adw.PreferencesPage();


    const dialerGroup = new Adw.PreferencesGroup({
      title: 'Quick Dial',
    });

    const numberRow = new Adw.EntryRow({
      title: 'Phone Number',
    });
    
    const callButton = new Gtk.Button({
      icon_name: 'call-start-symbolic',
      css_classes: ['success', 'circular'],
      valign: Gtk.Align.CENTER,
    });
    callButton.connect("clicked", () => {
      const phoneNumber = numberRow.text.trim();

      if (!phoneNumber) {
        return;
      }

      const dialog = new CallDialog(this.parentWindow, phoneNumber);
      dialog.present();
    });
    numberRow.add_suffix(callButton);
    dialerGroup.add(numberRow);

    const historyGroup = new Adw.PreferencesGroup({
      title: 'Call History',
    });

    const call1 = new Adw.ActionRow({
      title: 'Reza',
      subtitle: 'Incoming • Today, 11:30 AM',
    });
    const iconCall1 = new Gtk.Image({
      icon_name: 'call-incoming-symbolic',
      css_classes: ['success'],
    });
    call1.add_prefix(iconCall1);

    const call2 = new Adw.ActionRow({
      title: '0987654321',
      subtitle: 'Missed • Yesterday',
    });
    const iconCall2 = new Gtk.Image({
      icon_name: 'call-missed-symbolic',
      css_classes: ['error'],
    });
    call2.add_prefix(iconCall2);

    const call3 = new Adw.ActionRow({
      title: 'Sarah',
      subtitle: 'Outgoing • 2 days ago',
    });
    const iconCall3 = new Gtk.Image({
      icon_name: 'call-outgoing-symbolic',
    });
    call3.add_prefix(iconCall3);

    historyGroup.add(call1);
    historyGroup.add(call2);
    historyGroup.add(call3);

    page.add(dialerGroup);
    page.add(historyGroup);

    return page;
  }
}
 