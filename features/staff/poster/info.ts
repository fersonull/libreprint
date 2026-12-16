/** What a shop's staff can change on the wall poster. */
export interface PosterInfo {
  shopName: string;
  wifiName: string;
  wifiPassword: string;
  /** For phones on the shop's Wi-Fi. */
  lanUrl: string;
  /** For phones anywhere else. */
  onlineUrl: string;
}

type Adapters = Record<string, { family: string | number; address: string; internal: boolean }[] | undefined>;

const PRIVATE = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;
const VIRTUAL = /vethernet|virtual|vmware|vbox|wsl|docker|tailscale|zerotier|hamachi/i;

/** The address other phones on the shop's Wi-Fi can reach this computer at, or "" if there is none. */
export function lanAddress(adapters: Adapters, visitedHost = "") {
  // Whoever is looking already got here over the network: that address works.
  const visited = visitedHost.split(":")[0];
  if (PRIVATE.test(visited)) return visited;
  const real = Object.entries(adapters)
    .filter(([name]) => !VIRTUAL.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter((a) => !a.internal && (a.family === "IPv4" || a.family === 4) && PRIVATE.test(a.address))
    .map((a) => a.address);
  // Home and shop routers mostly hand out 192.168.
  return real.find((a) => a.startsWith("192.168.")) ?? real[0] ?? "";
}

/** A phone's camera only opens an address that says how: staff may type one without. */
export const fullUrl = (url: string, scheme: "http" | "https") => (/^[a-z]+:\/\//i.test(url.trim()) ? url.trim() : `${scheme}://${url.trim()}`);

/** Whether two links go to the same machine and port, however they are typed. */
export const sameHost = (a: string, b: string) => shortUrl(a).split(/[/?#]/)[0].toLowerCase() === shortUrl(b).split(/[/?#]/)[0].toLowerCase();

/** As printed for typing: no "http://". */
export const shortUrl = (url: string) => url.trim().replace(/^https?:\/\//i, "");
