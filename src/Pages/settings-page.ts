import Gtk from "gi://Gtk?version=4.0";
import Adw from "@girs/adw-1";
import Gio from "gi://Gio";
import GObject from "gi://GObject";


export class SettingsPage {
    public createSettingsPage(parentWindow: Gtk.Window): Gtk.Widget {
        const page = new Adw.PreferencesPage();

       
        const generalGroup = new Adw.PreferencesGroup({
            title: 'General Settings',
        });

        const deviceName = new Adw.EntryRow({
            title: 'Device name',
            text: 'Ubuntu Desktop',
        });

        const autoAccept = new Adw.SwitchRow({
            title: 'Auto accept',
            subtitle: 'Save incoming files without confirmation',
        });

    
        const receiveFromOptions = Gtk.StringList.new([
            "Everyone",
            "Contacts Only",
            "Nobody"
        ]);

        const receiveFrom = new Adw.ComboRow({
            title: 'Receive From',
            subtitle: 'Who can discover and send files to this device',
            model: receiveFromOptions,
            selected: 0  
        });

   
        const pairDevices = new Adw.ActionRow({
            title: 'Pair Device',
            subtitle: 'Show and manage paired devices list',
            activatable: true,
        });

       
        const arrow = new Gtk.Image({
            icon_name: 'go-next-symbolic',
            valign: Gtk.Align.CENTER
        });
        pairDevices.add_suffix(arrow);

      
        pairDevices.connect('activated', () => {
            this.showPairDevicesDialog(parentWindow);
        });

        generalGroup.add(deviceName);
        generalGroup.add(receiveFrom);
        generalGroup.add(autoAccept);
        generalGroup.add(pairDevices);

       
        const fileGroup = new Adw.PreferencesGroup({
            title: 'Files & Storage',
        });

        const saveLocation = new Adw.EntryRow({
            title: 'Save Location',
            text: '~/Downloads/SendMe',
        });

        const maxFileSize = new Adw.EntryRow({
            title: 'Max File Size Accept(MB)',
            text: '500',
        });

        fileGroup.add(saveLocation);
        fileGroup.add(maxFileSize);
 
        const notificationGroup = new Adw.PreferencesGroup({
            title: 'Notifications & Sounds',
        });

        
        const enableNotifications = new Adw.SwitchRow({
            title: 'Enable Notifications',
            active: true
        });

       
        const soundOnReceive = new Adw.SwitchRow({
            title: 'Play sound on receiving file',
            active: true
        });

         
        const soundOnComplete = new Adw.SwitchRow({
            title: 'Play sound on transfer complete',
            active: true
        });

 
        enableNotifications.bind_property(
            'active',
            soundOnReceive,
            'sensitive',
            GObject.BindingFlags.DEFAULT
        );
        enableNotifications.bind_property(
            'active',
            soundOnComplete,
            'sensitive',
         GObject.BindingFlags.DEFAULT

        );

        notificationGroup.add(enableNotifications);
        notificationGroup.add(soundOnReceive);
        notificationGroup.add(soundOnComplete);

        // ==========================================
        // ADD GROUPS TO PAGE
        // ==========================================
        page.add(generalGroup);
        page.add(fileGroup);
        page.add(notificationGroup);

        return page;
    }

 
    private showPairDevicesDialog(parentWindow: Gtk.Window): void {
        const dialog = new Gtk.Dialog({
            title: 'Paired Devices',
            transient_for: parentWindow,
            modal: true,
            default_width: 400,
            default_height: 350,
            use_header_bar: 1 // استفاده از HeaderBar استاندارد GNOME
        });

   
        const contentArea = dialog.get_content_area();
        contentArea.margin_top = 12;
        contentArea.margin_bottom = 12;
        contentArea.margin_start = 12;
        contentArea.margin_end = 12;
        contentArea.spacing = 10;

        
        const label = new Gtk.Label({
            label: 'Manage your paired devices below:',
            halign: Gtk.Align.START,
            css_classes: ['dim-label']
        });
        contentArea.append(label);

    
        const scrolledWindow = new Gtk.ScrolledWindow({
            hscrollbar_policy: Gtk.PolicyType.NEVER,
            vscrollbar_policy: Gtk.PolicyType.AUTOMATIC,
            min_content_height: 200,
            vexpand: true
        });

        const listBox = new Gtk.ListBox({
            selection_mode: Gtk.SelectionMode.NONE,
            css_classes: ['boxed-list']  
        });

      
        const mockDevices = [
            { name: "Samsung A53 (Erfan)", type: "phone", status: "Connected" },
            { name: "Linux Laptop", type: "computer", status: "Offline" }
        ];

        mockDevices.forEach(device => {
            const row = new Adw.ActionRow({
                title: device.name,
                subtitle: device.status
            });

         
            const icon = new Gtk.Image({
                icon_name: device.type === 'phone' ? 'phone-symbolic' : 'computer-symbolic'
            });
            row.add_prefix(icon);

            
            const disconnectBtn = new Gtk.Button({
                icon_name: 'user-trash-symbolic',
                valign: Gtk.Align.CENTER,
                css_classes: ['destructive-action', 'flat']
            });
            
            disconnectBtn.connect('clicked', () => {
                
                listBox.remove(row);
            });

            row.add_suffix(disconnectBtn);
            listBox.append(row);
        });

        scrolledWindow.set_child(listBox);
        contentArea.append(scrolledWindow);

     
        dialog.add_button('Close', Gtk.ResponseType.CLOSE);
        dialog.connect('response', () => {
            dialog.destroy();
        });

        dialog.present();
    }
}
