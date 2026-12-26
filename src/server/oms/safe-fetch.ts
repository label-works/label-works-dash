import "server-only";

import { lookup } from "node:dns/promises";
import { BlockList, isIPv6 } from "node:net";

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
] as const) {
  blocked.addSubnet(net, bits, "ipv4");
}
blocked.addAddress("::", "ipv6");
blocked.addAddress("::1", "ipv6");
blocked.addSubnet("fc00::", 7, "ipv6");
blocked.addSubnet("fe80::", 10, "ipv6");

/** Store addresses are typed by users, so never let the server call a private or internal host. */
export async function safeFetchJson<T>(url: URL, init: RequestInit): Promise<T> {
  if (url.protocol !== "https:") throw new Error("The store address must start with https.");
  const addresses = await lookup(url.hostname, { all: true }).catch(() => []);
  if (!addresses.length) throw new Error("Could not find that store address.");
  if (addresses.some(({ address }) => blocked.check(address, isIPv6(address) ? "ipv6" : "ipv4"))) {
    throw new Error("That store address is not allowed.");
  }
  const response = await fetch(url, {
    ...init,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`The store replied with error ${response.status}. Check the address and keys.`);
  return (await response.json()) as T;
}
