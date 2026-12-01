import { ApiClientBase } from "../Services/ApiClientBase";
import { SettingsStore } from "../Core/settings-store";
import { AppConfig } from "../Services/AppConfig";

export class AppService {
  constructor(
    private readonly api: ApiClientBase,
    private readonly settings: SettingsStore,
  ) {

  }


async GetAppServices(): Promise<any> {
    const response = await this.api.get<any>(
        "GetAppService",
        {
            appKey: AppConfig.AppKey,
            appName: AppConfig.AppName,
        },
        {'serviceActivatedCode'  : "SM_PRO"},
        {
            cache: false,
            ttl: 5 * 60 * 1000,
        }
    );

    console.log(response);
    return response;
}
}
