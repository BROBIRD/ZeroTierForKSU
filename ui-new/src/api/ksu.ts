import { exec, spawn, moduleInfo } from 'kernelsu';

export class KsuApi {
  private static debug = false;

  private static ztPath = "/data/adb/zerotier";
  static setDebug(enabled: boolean) {
    this.debug = enabled;
    if (enabled) {
      console.log("[KSU] Debug mode enabled");
    }
  }

  static getDebug(): boolean {
    return this.debug;
  }

  static async getModuleInfo(): Promise<any> {
    try {
      // @ts-ignore
      if (typeof ksu !== 'undefined') {
        let info = await moduleInfo();
        if (typeof info === 'string') {
          try {
            info = JSON.parse(info);
          } catch (e) {
            console.error("[KSU] Failed to parse module info JSON", e);
          }
        }
        if (this.debug) console.log("[KSU] Module Info:", info);
        return info;
      } else {
        if (import.meta.env.DEV) {
          const { KsuApiMock } = await import('./ksu.mock');
          return KsuApiMock.getModuleInfo();
        }
        return {};
      }
    } catch (e) {
      console.error("[KSU] Failed to get module info", e);
      return {};
    }
  }

  static async exec(cmd: string): Promise<string> {
    try {
      // @ts-ignore
      if (typeof ksu !== 'undefined') {
        if (this.debug) console.log(`[KSU] >>> Executing: ${cmd}`);
        const { errno, stdout, stderr } = await exec(cmd);
        if (errno === 0) {
          if (this.debug) console.log(`[KSU] <<< Output (${cmd}):`, stdout);
          return stdout;
        } else {
          // Handle specific case where service is stopped and api.sh returns "{}" on stderr
          // or curl connection refused (errno 7) when service is stopped/stopping
          if (
            (stderr && (stderr.trim() === "{}" || stderr.includes("{}"))) ||
            (cmd.includes("local status") && (errno === 7 || errno === 1))
          ) {
            if (this.debug) console.log(`[KSU] <<< Service Stopped ({})`);
            return "{}";
          }
          console.error(`[KSU] Command failed: ${cmd}`, stderr);
          throw new Error(stderr || `Command failed with errno ${errno}`);
        }
      } else {
        if (import.meta.env.DEV) {
          if (this.debug) console.log(`[Mock] >>> Executing: ${cmd}`);
          const { KsuApiMock } = await import('./ksu.mock');
          const res = await KsuApiMock.exec(cmd);
          if (this.debug) console.log(`[Mock] <<< Output (${cmd}):`, res);
          return res;
        }
        return "";
      }
    } catch (error) {
      console.error(`[KSU] Error executing ${cmd}:`, error);
      throw error;
    }
  }


  static async spawn(cmd: string, args: string[]): Promise<any> {
    try {
      // @ts-ignore
      if (typeof ksu !== 'undefined') {
        if (this.debug) console.log(`[KSU] >>> Spawning: ${cmd} ${args.join(' ')}`);
        // @ts-ignore
        const child = spawn(cmd, args);
        return child;
      } else {
        if (import.meta.env.DEV) {
          if (this.debug) console.log(`[Mock] >>> Spawning: ${cmd} ${args.join(' ')}`);
          const { KsuApiMock } = await import('./ksu.mock');
          return KsuApiMock.spawn(cmd, args);
        }
        return null;
      }
    } catch (error) {
      console.error(`[KSU] Error spawning ${cmd}:`, error);
      throw error;
    }
  }

  static async spawnAsync(cmd: string, args: string[], timeout: number = 5000): Promise<string> {
    return new Promise((resolve, reject) => {
      let stdout = "";
      let stderr = "";
      let timer: any;

      const finish = (result: string, isError: boolean) => {
        if (timer) clearTimeout(timer);
        if (isError) reject(new Error(result));
        else resolve(result);
      };

      this.spawn(cmd, args).then((child) => {
        if (!child) {
          resolve("");
          return;
        }

        timer = setTimeout(() => {
          if (child.kill) child.kill();
          finish(`Command timeout: ${cmd} ${args.join(' ')}`, true);
        }, timeout);

        child.on('stdout', (data: string) => {
          stdout += data;
        });

        child.on('stderr', (data: string) => {
          stderr += data;
        });

        child.on('exit', (code: number) => {
          if (code === 0) {
            finish(stdout, false);
          } else {
            finish(stderr || `Process exited with code ${code}`, true);
          }
        });
      }).catch(reject);
    });
  }

  static async getSystemStatus(): Promise<any> {
    const res = await this.exec(`sh /data/adb/modules/ZeroTierForKSU/zerotier.sh status`);
    try {
      const status = JSON.parse(res);
      if (this.debug) console.log("[KSU] Parsed Status:", status);

      // Handle empty object response
      if (Object.keys(status).length === 0) {
        console.warn("[KSU] Status returned empty object, returning default stopped state");
        return {
          enable: "",
          branch: "main",
          firewall: false,
          autoStart: false,
          apiToken: "",
          dns: "",
          uninstallKeep: false,
          routerRuleNew: 1,
          cliStatus: ""
        };
      }
      return status;
    } catch (e) {
      console.error("Failed to parse status JSON", e);
      return {};
    }
  }

  static async toggleAutoStart(enabled: boolean): Promise<void> {
    const cmd = enabled
      ? `rm ${this.ztPath}/MANUAL`
      : `touch ${this.ztPath}/MANUAL`;
    await this.exec(cmd);
  }

  static async toggleKeepData(enabled: boolean): Promise<void> {
    const cmd = enabled
      ? `touch ${this.ztPath}/KEEP_ON_UNINSTALL`
      : `rm ${this.ztPath}/KEEP_ON_UNINSTALL`;
    await this.exec(cmd);
  }

  static async toggleFirewall(enabled: boolean): Promise<void> {
    const action = enabled ? "A" : "D";
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/api.sh local firewall ${action}`);
  }

  static async switchChannel(channel: 'main' | 'dev'): Promise<void> {
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/zerotier.sh switch ${channel}`);
  }

  static async toggleCustomRouting(enabled: boolean): Promise<void> {
    const cmd = enabled
      ? `touch ${this.ztPath}/state/rule_new`
      : `rm ${this.ztPath}/state/rule_new`;
    await this.exec(cmd);
  }

  static async orbit(moonId: string): Promise<void> {
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/api.sh local moon orbit ${moonId}`);
  }

  static async unorbit(moonId: string): Promise<void> {
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/api.sh local moon deorbit ${moonId}`);
  }

  static async updateApiToken(token: string): Promise<void> {
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/api.sh apiToken update "${token}"`);
  }

  static async updateDns(dns: string): Promise<void> {
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/api.sh dns update "${dns.trim()}"`);
  }

  // ======================== base64 transport helpers ========================

  private static b64Encode(content: string): string {
    return btoa(
      encodeURIComponent(content).replace(/%([0-9A-F]{2})/g, (_, p1: string) => {
        return String.fromCharCode(parseInt(p1, 16));
      }),
    );
  }

  private static b64Decode(b64: string): string {
    return decodeURIComponent(
      Array.prototype.map
        .call(atob(b64.replace(/\s+/g, "")), (c: string) => {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join(""),
    );
  }

  // ======================== third-party planet ========================

  static async planetList(): Promise<PlanetListInfo> {
    const res = await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet list`,
    );
    const info: PlanetListInfo = {
      planets: [],
      usingCustom: false,
      backup: false,
      worldId: "",
      worldTimestamp: "",
    };
    if (!res) return info;
    try {
      const parsed = JSON.parse(res);
      info.planets = Array.isArray(parsed.planets) ? parsed.planets : [];
      info.usingCustom = parsed.usingCustom === true || parsed.usingCustom === "true";
      info.backup = parsed.backup === true || parsed.backup === "true";
      info.worldId = parsed.worldId || "";
      info.worldTimestamp = parsed.worldTimestamp || "";
      return info;
    } catch (e) {
      console.error("Failed to parse planet list", e);
      return info;
    }
  }

  static async planetShow(name: string): Promise<string> {
    const res = await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet show "${name}"`,
    );
    if (!res) return "";
    try {
      // The shell returns base64 so multi-line planet files survive transport
      return this.b64Decode(res);
    } catch (e) {
      console.error("Failed to decode planet content", e);
      return "";
    }
  }

  static async planetAdd(name: string, content: string): Promise<void> {
    await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet add "${name}" '${this.b64Encode(content)}'`,
    );
  }

  static async planetEdit(name: string, content: string): Promise<void> {
    await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet edit "${name}" '${this.b64Encode(content)}'`,
    );
  }

  static async planetCopy(src: string, dst: string): Promise<void> {
    await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet copy "${src}" "${dst}"`,
    );
  }

  static async planetDelete(name: string): Promise<void> {
    await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet delete "${name}"`,
    );
  }

  static async planetApply(name: string): Promise<void> {
    await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh planet apply "${name}"`,
    );
  }

  static async planetRestore(): Promise<void> {
    await this.exec(`sh /data/adb/modules/ZeroTierForKSU/api.sh planet restore`);
  }

  // ======================== node identity (import/export) ========================

  static async identityList(): Promise<IdentityListInfo> {
    const res = await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh identity list`,
    );
    const info: IdentityListInfo = { address: "", files: [] };
    if (!res) return info;
    try {
      const parsed = JSON.parse(res);
      info.address = parsed.address || "";
      info.files = Array.isArray(parsed.files) ? parsed.files : [];
      return info;
    } catch (e) {
      console.error("Failed to parse identity list", e);
      return info;
    }
  }

  static async identityShow(name: string): Promise<string> {
    const res = await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh identity show "${name}"`,
    );
    if (!res) return "";
    try {
      return this.b64Decode(res);
    } catch (e) {
      console.error("Failed to decode identity content", e);
      return "";
    }
  }

  static async identityImport(name: string, content: string): Promise<void> {
    await this.exec(
      `sh /data/adb/modules/ZeroTierForKSU/api.sh identity import "${name}" '${this.b64Encode(content)}'`,
    );
  }

  static async openUrl(url: string): Promise<void> {
    await this.exec(`am start -a android.intent.action.VIEW -d "${url}"`);
  }


}
