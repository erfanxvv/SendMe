import { DeviceInfo } from "./TcpClient";


export interface MusicFileModel {
    name: string,
    path : string,
}

export class MusicService {

    constructor(device?: DeviceInfo) {
        
    }

    async GetMusicList () {

        

    }


    // async DowloadMusicToMemory () : Promise<File> {


    //     return  File[[],""];
    // }

    async SearchForMusic () : Promise<string> {


        return "";
    }





}