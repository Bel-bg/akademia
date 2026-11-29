/**
 * Simulateur d'équipements réseau pour les quêtes « Réseaux avancés ».
 *
 * Il reproduit ce qui compte sur le terrain : une configuration à la Cisco IOS (modes, abréviations, messages d'erreur),
 * des VLAN et trunks qui isolent vraiment les domaines de diffusion, une table de routage (connecté, statique, OSPF),
 * des ACL, du NAT, du DHCP, et des commandes ping / traceroute / nmap dont le résultat dépend de ce qui est configuré.
 * Rien n'est « codé en dur » par scénario : si la configuration est juste, ça marche ; sinon, ça échoue comme en vrai.
 */

export type DevKind = 'router' | 'switch' | 'pc' | 'kali' | 'server' | 'internet';

export interface NetDeviceDef {
  id: string;
  kind: DevKind;
  label?: string;
  /** Ports supplémentaires à créer (commutateurs). */
  ports?: string[];
  /** Configuration de départ, collée ligne par ligne en mode configuration (routeurs, commutateurs). */
  config?: string[];
  /** Adressage d'un poste ou d'un serveur ; dhcp : le poste attend un bail. */
  ip?: { addr: string; mask: string; gw?: string; dhcp?: boolean; dns?: string };
  /** Ports TCP ouverts d'un serveur : { "80": "http" }. */
  services?: Record<string, string>;
  /** Adresses supplémentaires auxquelles répond un serveur « Internet ». */
  answers?: string[];
  /** Enregistrements DNS que sert cet équipement : nom -> adresse. */
  records?: Record<string, string>;
}
export interface NetLinkDef { a: string; b: string }
export interface NetTopology { devices: NetDeviceDef[]; links: NetLinkDef[] }

import { completeCli, promptOf, runCli } from './netcli';
import { canonIf, inNet, ip2n, isSub, maskFromLen, maskLen, n2ip, net, parentOf } from './netaddr';
export * from './netaddr';

// ---------------------------------------------------------------- modèle
export interface Iface {
  name: string;
  admin: boolean;
  ip?: { addr: number; mask: number };
  ipv6: string[];
  desc?: string;
  mode: 'access' | 'trunk';
  vlan: number;
  allowed: 'all' | number[];
  native: number;
  encap?: { vlan: number; native: boolean };
  aclIn?: string;
  aclOut?: string;
  nat?: 'inside' | 'outside';
  ospfArea?: number;
  portSec?: { max: number; violation: string; sticky: boolean };
  extra: string[];
}
export interface AclRule {
  seq: number;
  action: 'permit' | 'deny';
  proto: 'ip' | 'tcp' | 'udp' | 'icmp';
  src: { net: number; wild: number };
  dst: { net: number; wild: number };
  sport?: PortMatch;
  dport?: PortMatch;
  est?: boolean;
  log?: boolean;
  text: string;
  hits: number;
}
export interface PortMatch { op: 'eq' | 'gt' | 'lt' | 'range'; a: number; b?: number }
export interface Acl { name: string; type: 'standard' | 'extended'; rules: AclRule[] }
export interface StaticRoute { net: number; mask: number; via?: number; iface?: string; null0?: boolean; ad: number }
export interface OspfCfg {
  pid: number; rid?: number; nets: { net: number; wild: number; area: number }[]; passive: Set<string>; passiveDefault: boolean;
  defOrig: boolean; defAlways: boolean; redistC: boolean; redistS: boolean;
}
export interface DhcpPool { name: string; net?: number; mask?: number; gw?: number; dns?: number; lease?: string }
export interface NatEntry { proto: string; inLocal: string; inGlobal: string; outGlobal: string }
export interface Route { net: number; mask: number; code: string; ad: number; metric: number; via?: number; iface?: string; text?: string }
export type Mode = 'priv' | 'config' | 'if' | 'vlan' | 'router' | 'line' | 'nacl' | 'dhcp';

export interface Dev {
  def: NetDeviceDef;
  id: string;
  kind: DevKind;
  hostname: string;
  mode: Mode;
  user: boolean;
  ctx: { iface?: string; vlan?: number; acl?: string; dhcp?: string; line?: string; ifaces?: string[] };
  ifaces: Map<string, Iface>;
  vlans: Map<number, string>;
  routes: StaticRoute[];
  ospf?: OspfCfg;
  acls: Map<string, Acl>;
  dhcpPools: Map<string, DhcpPool>;
  dhcpExcluded: { lo: number; hi: number }[];
  dhcpOff: boolean;
  bindings: { ip: number; host: string }[];
  natRules: { acl: string; iface: string }[];
  natTable: NatEntry[];
  vty: { transport: string[]; login?: string; aclIn?: string; password?: boolean };
  lineExtra: string[];
  ipRouting: boolean;
  ipv6Routing: boolean;
  v6routes: string[];
  gateway?: number;
  secrets: string[];
  misc: string[];
  host: { ip?: { addr: number; mask: number }; gw?: number; dns?: number; dhcp: boolean };
}

export type Pkt = {
  src: number; dst: number; proto: 'icmp' | 'tcp' | 'udp'; dport?: number; sport?: number; ttl: number;
  est?: boolean; natBack?: { dev: string; inside: number };
};
export interface Probe {
  ok: boolean;
  kind: 'ok' | 'unreach' | 'timeout' | 'ttl' | 'denied' | 'refused' | 'nodns';
  at?: string;
  hopIp?: number;
  dev?: string;
  closed?: boolean;
}

export const PORT_NAMES: Record<string, number> = { www: 80, http: 80, https: 443, telnet: 23, ssh: 22, domain: 53, ftp: 21, smtp: 25, pop3: 110, ntp: 123, snmp: 161, 'ftp-data': 20, tftp: 69 };
export const portName = (p: number): string => ({ 80: 'www', 23: 'telnet', 53: 'domain', 21: 'ftp', 25: 'smtp', 110: 'pop3', 20: 'ftp-data' } as Record<number, string>)[p] ?? String(p);
export const SERVICE_NAMES: Record<number, string> = { 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 80: 'http', 110: 'pop3', 135: 'msrpc', 139: 'netbios-ssn', 443: 'https', 445: 'microsoft-ds', 3306: 'mysql', 3389: 'ms-wbt-server', 8080: 'http-proxy' };

export class NetSim {
  readonly devs = new Map<string, Dev>();
  private links = new Map<string, string>();
  private version = 0;
  private domainCache = new Map<string, { dev: string; iface: string }[]>();
  private ospfCache: { v: number; routes: Map<string, Route[]> } | null = null;
  private lastAdj = new Map<string, { to: string; nextIp: number; cost: number }[]>();

  constructor(readonly topo: NetTopology) {
    for (const def of topo.devices) this.devs.set(def.id, this.makeDev(def));
    for (const l of topo.links) {
      const [da, pa] = l.a.split(':');
      const [db, pb] = l.b.split(':');
      const A = this.dev(da), B = this.dev(db);
      const na = this.ensureIf(A, pa).name, nb = this.ensureIf(B, pb).name;
      this.links.set(`${da}:${na}`, `${db}:${nb}`);
      this.links.set(`${db}:${nb}`, `${da}:${na}`);
    }
    for (const def of topo.devices) {
      if (def.config?.length) this.dev(def.id).mode = 'config';
      for (const line of def.config ?? []) {
        const r = this.exec(def.id, line);
        if (r.error) throw new Error(`Configuration initiale de ${def.id} : « ${line} » → ${r.output}`);
      }
      const d = this.dev(def.id);
      d.mode = 'priv';
      d.ctx = {};
    }
    this.touch();
  }

  // ---------------------------------------------------------------- interface en ligne de commande
  exec(devId: string, line: string): { output: string; error: boolean } {
    return runCli(this, devId, line);
  }
  prompt(devId: string): string {
    return promptOf(this, devId);
  }
  help(devId: string, line: string): string[] {
    return completeCli(this, devId, line);
  }

  // ---------------------------------------------------------------- construction
  private makeDev(def: NetDeviceDef): Dev {
    const d: Dev = {
      def, id: def.id, kind: def.kind, hostname: def.label ?? def.id, mode: 'priv', user: false, ctx: {}, ifaces: new Map(), vlans: new Map([[1, 'default']]),
      routes: [], acls: new Map(), dhcpPools: new Map(), dhcpExcluded: [], dhcpOff: false, bindings: [], natRules: [], natTable: [],
      vty: { transport: [] }, lineExtra: [], ipRouting: def.kind === 'router', ipv6Routing: false, v6routes: [], secrets: [], misc: [], host: { dhcp: false },
    };
    if (def.kind === 'router' || def.kind === 'switch') d.hostname = def.label ?? (def.kind === 'router' ? 'Router' : 'Switch');
    for (const p of def.ports ?? []) this.ensureIf(d, p);
    if (def.ip) {
      d.host = { dhcp: !!def.ip.dhcp, gw: def.ip.gw ? ip2n(def.ip.gw) ?? undefined : undefined, dns: def.ip.dns ? ip2n(def.ip.dns) ?? undefined : undefined };
      if (!def.ip.dhcp) d.host.ip = { addr: ip2n(def.ip.addr)!, mask: ip2n(def.ip.mask)! };
    }
    return d;
  }
  dev(id: string): Dev {
    const d = this.devs.get(id);
    if (!d) throw new Error(`Équipement inconnu : ${id}`);
    return d;
  }
  ensureIf(d: Dev, raw: string): Iface {
    const name = canonIf(raw) ?? raw;
    let f = d.ifaces.get(name);
    if (!f) {
      const admin = !((d.kind === 'router' && !isSub(name) && !name.startsWith('Loopback')) || name.startsWith('Vlan'));
      f = { name, admin, ipv6: [], mode: 'access', vlan: 1, allowed: 'all', native: 1, extra: [] };
      d.ifaces.set(name, f);
    }
    return f;
  }
  touch() {
    this.version++;
    this.domainCache.clear();
    this.ospfCache = null;
  }
  peer(dev: string, iface: string): { dev: string; iface: string } | null {
    const p = this.links.get(`${dev}:${iface}`);
    if (!p) return null;
    const i = p.indexOf(':');
    return { dev: p.slice(0, i), iface: p.slice(i + 1) };
  }

  // ---------------------------------------------------------------- état des interfaces
  /** Adresse effective d'une interface (équipements réseau) ou du poste. */
  ipOf(d: Dev, f: Iface): { addr: number; mask: number } | undefined {
    if (d.kind === 'pc' || d.kind === 'kali' || d.kind === 'server' || d.kind === 'internet') return f.name === 'eth0' ? (d.host.ip ?? undefined) : undefined;
    return f.ip;
  }
  /** Ligne physique active : pas d'arrêt administratif, câble branché, pair actif. */
  linkUp(d: Dev, f: Iface): boolean {
    if (!f.admin) return false;
    if (f.name.startsWith('Loopback')) return true;
    if (f.name.startsWith('Vlan')) return d.vlans.has(+f.name.slice(4));
    const phys = isSub(f.name) ? d.ifaces.get(parentOf(f.name)) : f;
    if (!phys || !phys.admin) return false;
    const p = this.peer(d.id, phys.name);
    if (!p) return false;
    const pf = this.dev(p.dev).ifaces.get(p.iface);
    return !!pf && pf.admin;
  }

  // ---------------------------------------------------------------- domaine de diffusion (VLAN, trunks)
  /** Interfaces L3 joignables sans routeur depuis (dev, iface) : même domaine de diffusion et même VLAN. */
  domain(devId: string, ifName: string): { dev: string; iface: string }[] {
    const key = `${devId}:${ifName}`;
    const cached = this.domainCache.get(key);
    if (cached) return cached;
    const out = new Map<string, { dev: string; iface: string }>();
    const seen = new Set<string>();
    const origin = `${devId}:${ifName}`;
    const d0 = this.dev(devId);
    const f0 = d0.ifaces.get(ifName)!;
    const allowed = (p: Iface, v: number) => p.allowed === 'all' || p.allowed.includes(v);

    const flood = (sw: Dev, vlan: number, from: string | null) => {
      const svi = sw.ifaces.get(`Vlan${vlan}`);
      if (svi && svi.admin && svi.ip && `${sw.id}:${svi.name}` !== origin) out.set(`${sw.id}:${svi.name}`, { dev: sw.id, iface: svi.name });
      for (const q of sw.ifaces.values()) {
        if (q.name.startsWith('Vlan') || q.name === from || !q.admin) continue;
        if (q.mode === 'access' && q.vlan === vlan) transmit(sw.id, q.name, null);
        else if (q.mode === 'trunk' && allowed(q, vlan)) transmit(sw.id, q.name, vlan === q.native ? null : vlan);
      }
    };
    const transmit = (devId2: string, port: string, tag: number | null) => {
      const tk = `${devId2}:${port}:${tag}`;
      if (seen.has(tk)) return;
      seen.add(tk);
      const p = this.peer(devId2, port);
      if (!p) return;
      const pd = this.dev(p.dev);
      const pf = pd.ifaces.get(p.iface);
      if (!pf || !pf.admin) return;
      if (pd.kind === 'switch') {
        let vlan: number;
        if (pf.mode === 'access') {
          if (tag !== null) return;
          vlan = pf.vlan;
        } else {
          vlan = tag ?? pf.native;
          if (tag !== null && !allowed(pf, tag)) return;
        }
        if (!pd.vlans.has(vlan)) return;
        flood(pd, vlan, pf.name);
        return;
      }
      // routeur ou poste
      if (tag === null) {
        const main = pd.kind === 'router' ? pf : pf;
        const nativeSub = [...pd.ifaces.values()].find((s) => isSub(s.name) && parentOf(s.name) === pf.name && s.encap?.native);
        const target = nativeSub ?? main;
        if (this.ipOf(pd, target) && target.admin && `${pd.id}:${target.name}` !== origin) out.set(`${pd.id}:${target.name}`, { dev: pd.id, iface: target.name });
      } else {
        const sub = [...pd.ifaces.values()].find((s) => isSub(s.name) && parentOf(s.name) === pf.name && s.encap?.vlan === tag && !s.encap.native);
        if (sub && sub.admin && this.ipOf(pd, sub) && `${pd.id}:${sub.name}` !== origin) out.set(`${pd.id}:${sub.name}`, { dev: pd.id, iface: sub.name });
      }
    };

    if (f0.name.startsWith('Vlan')) {
      if (f0.admin && d0.vlans.has(+f0.name.slice(4))) flood(d0, +f0.name.slice(4), null);
    } else if (this.linkUp(d0, f0)) {
      const phys = isSub(ifName) ? parentOf(ifName) : ifName;
      const tag = isSub(ifName) && !f0.encap?.native ? (f0.encap?.vlan ?? null) : null;
      transmit(devId, phys, tag);
    }
    const res = [...out.values()];
    this.domainCache.set(key, res);
    return res;
  }

  // ---------------------------------------------------------------- routage
  canRoute(d: Dev): boolean {
    return d.kind === 'router' || d.kind === 'internet' || (d.kind === 'switch' && d.ipRouting);
  }
  /** Table de routage : une meilleure route par préfixe. */
  routeTable(d: Dev): Route[] {
    const all: Route[] = [];
    for (const f of d.ifaces.values()) {
      const ip = this.ipOf(d, f);
      if (ip && this.linkUp(d, f) && this.canRoute(d)) all.push({ net: net(ip.addr, ip.mask), mask: ip.mask, code: 'C', ad: 0, metric: 0, iface: f.name });
    }
    for (const r of d.routes) {
      if (r.null0) { all.push({ net: r.net, mask: r.mask, code: 'S', ad: r.ad, metric: 0, iface: 'Null0' }); continue; }
      if (r.iface) {
        const f = d.ifaces.get(r.iface);
        if (f && this.linkUp(d, f)) all.push({ net: r.net, mask: r.mask, code: 'S', ad: r.ad, metric: 0, iface: r.iface });
        continue;
      }
      if (r.via !== undefined && this.resolveVia(d, r.via, all)) all.push({ net: r.net, mask: r.mask, code: 'S', ad: r.ad, metric: 0, via: r.via });
    }
    for (const r of this.ospfRoutes().get(d.id) ?? []) all.push(r);
    const best = new Map<string, Route>();
    for (const r of all) {
      const k = `${r.net}/${r.mask}`;
      const cur = best.get(k);
      if (!cur || r.ad < cur.ad || (r.ad === cur.ad && r.metric < cur.metric)) best.set(k, r);
    }
    return [...best.values()].sort((a, b) => a.net - b.net || maskLen(a.mask) - maskLen(b.mask));
  }
  private resolveVia(d: Dev, via: number, routes: Route[]): boolean {
    return routes.some((r) => r.code === 'C' && inNet(via, r.net, r.mask) && !this.isOwn(d, via));
  }
  private isOwn(d: Dev, ip: number): boolean {
    return [...d.ifaces.values()].some((f) => this.ipOf(d, f)?.addr === ip);
  }
  /** Route choisie pour une destination, avec l'interface de sortie et le prochain saut résolus. */
  lookup(d: Dev, dst: number, table?: Route[]): { iface: string; next: number; route: Route } | null {
    const rt = table ?? this.routeTable(d);
    let best: Route | null = null;
    for (const r of rt) if (inNet(dst, r.net, r.mask) && (!best || maskLen(r.mask) > maskLen(best.mask))) best = r;
    if (!best) return null;
    if (best.iface === 'Null0') return { iface: 'Null0', next: dst, route: best };
    if (best.code === 'C' || (best.iface && best.via === undefined)) return { iface: best.iface!, next: dst, route: best };
    // récursivité : le prochain saut doit lui-même être joignable
    const sub = this.lookup(d, best.via!, rt.filter((r) => r !== best));
    return sub ? { iface: sub.iface, next: best.via!, route: best } : null;
  }

  // ---------------------------------------------------------------- OSPF
  private ospfRoutes(): Map<string, Route[]> {
    if (this.ospfCache && this.ospfCache.v === this.version) return this.ospfCache.routes;
    const out = new Map<string, Route[]>();
    type En = { dev: string; iface: string; ip: number; mask: number; passive: boolean; area: number };
    const enabled = new Map<string, En[]>();
    for (const d of this.devs.values()) {
      if (!d.ospf) continue;
      const list: En[] = [];
      for (const f of d.ifaces.values()) {
        if (!f.ip || !this.linkUp(d, f)) continue;
        const st = d.ospf.nets.find((n) => inNet(f.ip!.addr, n.net, (~n.wild) >>> 0));
        const area = f.ospfArea ?? st?.area;
        if (area === undefined) continue;
        const passive = d.ospf.passive.has(f.name) || (d.ospf.passiveDefault && !d.ospf.passive.has(`no:${f.name}`));
        list.push({ dev: d.id, iface: f.name, ip: f.ip.addr, mask: f.ip.mask, passive, area });
      }
      enabled.set(d.id, list);
    }
    const adj = new Map<string, { to: string; nextIp: number; cost: number }[]>();
    for (const [id, list] of enabled) {
      for (const e of list) {
        if (e.passive) continue;
        for (const o of this.domain(id, e.iface)) {
          const peerEn = enabled.get(o.dev)?.find((x) => x.iface === o.iface);
          if (!peerEn || peerEn.passive || peerEn.area !== e.area || peerEn.mask !== e.mask || net(peerEn.ip, peerEn.mask) !== net(e.ip, e.mask)) continue;
          (adj.get(id) ?? adj.set(id, []).get(id)!).push({ to: o.dev, nextIp: peerEn.ip, cost: 1 });
        }
      }
    }
    this.lastAdj = adj;
    const adv = new Map<string, { net: number; mask: number; cost: number; ext: boolean }[]>();
    for (const [id, list] of enabled) {
      const d = this.dev(id);
      const a = list.map((e) => ({ net: net(e.ip, e.mask), mask: e.mask, cost: 1, ext: false }));
      if (d.ospf!.defOrig && (d.ospf!.defAlways || d.routes.some((r) => r.net === 0 && r.mask === 0))) a.push({ net: 0, mask: 0, cost: 1, ext: true });
      if (d.ospf!.redistS) for (const r of d.routes) if (!(r.net === 0 && r.mask === 0) && !r.null0) a.push({ net: r.net, mask: r.mask, cost: 20, ext: true });
      if (d.ospf!.redistC) for (const f of d.ifaces.values()) if (f.ip && this.linkUp(d, f) && !list.some((e) => e.iface === f.name)) a.push({ net: net(f.ip.addr, f.ip.mask), mask: f.ip.mask, cost: 20, ext: true });
      adv.set(id, a);
    }
    for (const src of enabled.keys()) {
      const dist = new Map<string, { cost: number; first: number }>([[src, { cost: 0, first: 0 }]]);
      const queue = [src];
      while (queue.length) {
        queue.sort((a, b) => dist.get(a)!.cost - dist.get(b)!.cost);
        const u = queue.shift()!;
        for (const e of adj.get(u) ?? []) {
          const nc = dist.get(u)!.cost + e.cost;
          const first = u === src ? e.nextIp : dist.get(u)!.first;
          const cur = dist.get(e.to);
          if (!cur || nc < cur.cost || (nc === cur.cost && first < cur.first)) { dist.set(e.to, { cost: nc, first }); queue.push(e.to); }
        }
      }
      const routes: Route[] = [];
      for (const [other, dd] of dist) {
        if (other === src) continue;
        for (const a of adv.get(other) ?? []) {
          const metric = a.ext ? a.cost : dd.cost + a.cost;
          routes.push({ net: a.net, mask: a.mask, code: a.ext ? 'O E2' : 'O', ad: 110, metric, via: dd.first });
        }
      }
      // on ne garde que ce qui n'est pas directement connecté
      out.set(src, routes.filter((r) => !(enabled.get(src) ?? []).some((e) => net(e.ip, e.mask) === r.net && e.mask === r.mask)));
    }
    this.ospfCache = { v: this.version, routes: out };
    return out;
  }
  ospfNeighbors(d: Dev): { id: string; rid: string; ip: string; iface: string }[] {
    this.ospfRoutes();
    const res: { id: string; rid: string; ip: string; iface: string }[] = [];
    if (!d.ospf) return res;
    for (const f of d.ifaces.values()) {
      if (!f.ip || !this.linkUp(d, f)) continue;
      for (const o of this.domain(d.id, f.name)) {
        const od = this.dev(o.dev);
        const of = od.ifaces.get(o.iface)!;
        if ((this.lastAdj.get(d.id) ?? []).some((e) => e.to === o.dev && e.nextIp === of.ip?.addr)) res.push({ id: o.dev, rid: n2ip(this.routerId(od)), ip: n2ip(of.ip!.addr), iface: f.name });
      }
    }
    return res;
  }
  routerId(d: Dev): number {
    if (d.ospf?.rid !== undefined) return d.ospf.rid;
    const lo = [...d.ifaces.values()].filter((f) => f.name.startsWith('Loopback') && f.ip).map((f) => f.ip!.addr);
    if (lo.length) return Math.max(...lo);
    const ips = [...d.ifaces.values()].filter((f) => f.ip && this.linkUp(d, f)).map((f) => f.ip!.addr);
    return ips.length ? Math.max(...ips) : 0;
  }

  // ---------------------------------------------------------------- ACL
  private matchAddr(a: { net: number; wild: number }, ip: number): boolean {
    return ((ip ^ a.net) & ~a.wild) >>> 0 === 0;
  }
  private matchPort(m: PortMatch | undefined, p: number | undefined): boolean {
    if (!m) return true;
    if (p === undefined) return false;
    return m.op === 'eq' ? p === m.a : m.op === 'gt' ? p > m.a : m.op === 'lt' ? p < m.a : p >= m.a && p <= (m.b ?? m.a);
  }
  /** Évalue une ACL ; compte les correspondances comme le ferait show access-lists. */
  aclAllows(d: Dev, name: string | undefined, pkt: Pkt): boolean {
    if (!name) return true;
    const acl = d.acls.get(name);
    if (!acl) return true;
    for (const r of acl.rules) {
      const protoOk = r.proto === 'ip' || r.proto === pkt.proto;
      if (!protoOk || !this.matchAddr(r.src, pkt.src)) continue;
      if (acl.type === 'extended') {
        if (!this.matchAddr(r.dst, pkt.dst)) continue;
        if (r.proto === 'tcp' || r.proto === 'udp') {
          if (!this.matchPort(r.sport, pkt.sport) || !this.matchPort(r.dport, pkt.dport)) continue;
          if (r.est && !pkt.est) continue;
        }
      }
      r.hits++;
      return r.action === 'permit';
    }
    return false;
  }

  // ---------------------------------------------------------------- acheminement
  private ifaceIp(d: Dev, name: string | null | undefined): number | undefined {
    const f = name ? d.ifaces.get(name) : undefined;
    return f ? this.ipOf(d, f)?.addr : undefined;
  }
  /** Services TCP ouverts d'un équipement. */
  services(d: Dev): Set<number> {
    const s = new Set<number>();
    for (const k of Object.keys(d.def.services ?? {})) s.add(+k);
    if (d.kind === 'internet') { s.add(80); s.add(443); s.add(53); }
    if (d.kind === 'router' || d.kind === 'switch') {
      const t = d.vty.transport;
      if (!t.length || t.includes('telnet') || t.includes('all')) s.add(23);
      if (t.includes('ssh') || t.includes('all')) s.add(22);
    }
    return s;
  }
  ownIps(d: Dev): number[] {
    const l = [...d.ifaces.values()].map((f) => this.ipOf(d, f)).filter((x): x is { addr: number; mask: number } => !!x).map((x) => x.addr);
    for (const a of d.def.answers ?? []) { const n = ip2n(a); if (n !== null) l.push(n); }
    return l;
  }
  private process(devId: string, ingress: string | null, pkt: Pkt): Probe & { pkt?: Pkt } {
    const d = this.dev(devId);
    const inF = ingress ? d.ifaces.get(ingress) : undefined;
    if (inF && !this.aclAllows(d, inF.aclIn, pkt)) return { ok: false, kind: 'denied', at: devId, hopIp: this.ifaceIp(d, ingress) };
    // paquet pour moi (après retour NAT éventuel)
    if (pkt.natBack && pkt.natBack.dev === devId && this.ownIps(d).includes(pkt.dst)) pkt = { ...pkt, dst: pkt.natBack.inside, natBack: undefined };
    else if (this.ownIps(d).includes(pkt.dst)) return { ...this.deliver(d, pkt), pkt };
    if (!this.canRoute(d)) return { ok: false, kind: 'timeout', at: devId };
    if (pkt.ttl - 1 <= 0) return { ok: false, kind: 'ttl', at: devId, hopIp: this.ifaceIp(d, ingress) };
    return this.forward(d, ingress, { ...pkt, ttl: pkt.ttl - 1 });
  }
  private deliver(d: Dev, pkt: Pkt): Probe {
    // ACL des lignes vty (access-class) : filtre l'accès d'administration SSH / Telnet
    if (pkt.proto === 'tcp' && (d.kind === 'router' || d.kind === 'switch') && (pkt.dport === 22 || pkt.dport === 23) && d.vty.aclIn && !this.aclAllows(d, d.vty.aclIn, pkt)) return { ok: false, kind: 'denied', at: d.id };
    if (pkt.proto === 'tcp') {
      if (!this.services(d).has(pkt.dport ?? 0)) return { ok: false, kind: 'refused', at: d.id, dev: d.id, closed: true };
    }
    if (pkt.proto === 'udp' && pkt.dport === 53 && !(d.def.records || d.kind === 'internet')) return { ok: false, kind: 'refused', at: d.id, dev: d.id, closed: true };
    return { ok: true, kind: 'ok', dev: d.id };
  }
  private forward(d: Dev, ingress: string | null, pkt: Pkt): Probe & { pkt?: Pkt } {
    const rt = this.routeTable(d);
    const hit = this.lookup(d, pkt.dst, rt);
    if (!hit || hit.iface === 'Null0') return { ok: false, kind: 'unreach', at: d.id, hopIp: this.ifaceIp(d, ingress) };
    const out = d.ifaces.get(hit.iface)!;
    // NAT : traduction de la source vers l'adresse de l'interface « outside »
    if (out.nat === 'outside' && ingress && d.ifaces.get(ingress)?.nat === 'inside' && !pkt.natBack) {
      const rule = d.natRules.find((r) => r.iface === out.name && d.acls.has(r.acl) && this.aclAllows(d, r.acl, { ...pkt, dst: 0 }));
      const outIp = out.ip;
      if (rule && outIp) {
        const sport = pkt.sport ?? (pkt.proto === 'icmp' ? 1 : 40000);
        d.natTable.push({ proto: pkt.proto, inLocal: `${n2ip(pkt.src)}:${sport}`, inGlobal: `${n2ip(outIp.addr)}:${sport}`, outGlobal: `${n2ip(pkt.dst)}:${pkt.proto === 'icmp' ? 1 : (pkt.dport ?? 0)}` });
        pkt = { ...pkt, natBack: { dev: d.id, inside: pkt.src }, src: outIp.addr };
      }
    }
    if (!this.aclAllows(d, out.aclOut, pkt)) return { ok: false, kind: 'denied', at: d.id, hopIp: this.ifaceIp(d, ingress) };
    const next = this.domain(d.id, out.name).find((e) => this.ifaceIp(this.dev(e.dev), e.iface) === hit.next);
    if (!next) {
      // un poste « Internet » répond pour toutes ses adresses supplémentaires
      return { ok: false, kind: 'timeout', at: d.id };
    }
    const res = this.process(next.dev, next.iface, pkt);
    return { ...res, pkt: res.pkt ?? pkt };
  }
  /** Premier saut d'un paquet émis par un équipement (poste, routeur ou commutateur). */
  private originate(d: Dev, pkt: Pkt): Probe & { pkt?: Pkt } {
    if (this.ownIps(d).includes(pkt.dst)) return { ...this.deliver(d, pkt), pkt };
    if (this.canRoute(d)) return this.forward(d, null, pkt);
    // poste : même sous-réseau en direct, sinon passerelle
    const eth = this.hostIface(d);
    const ip = eth ? this.ipOf(d, eth) : undefined;
    if (!eth || !ip || !this.linkUp(d, eth)) return { ok: false, kind: 'unreach', at: d.id };
    const nextIp = inNet(pkt.dst, ip.addr, ip.mask) ? pkt.dst : (d.host.gw ?? d.gateway);
    if (nextIp === undefined) return { ok: false, kind: 'unreach', at: d.id };
    const next = this.domain(d.id, eth.name).find((e) => this.ifaceIp(this.dev(e.dev), e.iface) === nextIp);
    if (!next) return { ok: false, kind: 'timeout', at: d.id };
    const res = this.process(next.dev, next.iface, pkt);
    return { ...res, pkt: res.pkt ?? pkt };
  }
  hostIface(d: Dev): Iface | undefined {
    if (d.kind === 'switch') return [...d.ifaces.values()].find((f) => f.name.startsWith('Vlan') && f.ip && f.admin);
    return d.ifaces.get('eth0');
  }
  srcIpOf(d: Dev, dst: number): number | null {
    if (d.kind === 'switch') return this.hostIface(d)?.ip?.addr ?? null;
    if (!this.canRoute(d)) return d.host.ip?.addr ?? null;
    const hit = this.lookup(d, dst);
    return hit ? this.ifaceIp(d, hit.iface) ?? null : null;
  }
  /** Aller-retour complet : le paquet doit arriver ET la réponse doit revenir. */
  probe(srcId: string, dst: number, proto: Pkt['proto'] = 'icmp', dport?: number, opts: { ttl?: number; source?: number } = {}): Probe {
    const d = this.dev(srcId);
    const src = opts.source ?? this.srcIpOf(d, dst);
    if (src === null) return { ok: false, kind: 'unreach', at: srcId };
    const sport = proto === 'icmp' ? undefined : 40000 + (dst & 0xff);
    const fwd = this.originate(d, { src, dst, proto, dport, sport, ttl: opts.ttl ?? 64 });
    if (!fwd.ok) return fwd;
    const at = this.dev(fwd.dev!);
    const seen = fwd.pkt!;
    const back = this.originate(at, { src: dst, dst: seen.src, proto, dport: sport, sport: dport, ttl: 64, est: true, natBack: seen.natBack });
    return back.ok || back.kind === 'refused' ? { ok: true, kind: 'ok', dev: at.id } : { ok: false, kind: 'timeout', at: back.at };
  }
  /** Route des sauts pour traceroute : adresse du routeur qui répond à chaque TTL. */
  trace(srcId: string, dst: number): { hops: (number | null)[]; reached: boolean } {
    const d = this.dev(srcId);
    const hops: (number | null)[] = [];
    const src = this.srcIpOf(d, dst);
    if (src === null) return { hops, reached: false };
    for (let ttl = 1; ttl <= 30; ttl++) {
      const r = this.originate(d, { src, dst, proto: 'icmp', ttl });
      if (r.ok) { hops.push(dst); return { hops, reached: true }; }
      if (r.kind === 'ttl') { hops.push(r.hopIp ?? null); continue; }
      hops.push(null);
      if (hops.slice(-3).every((h) => h === null)) return { hops, reached: false };
    }
    return { hops, reached: false };
  }
  /** Bail DHCP : le poste interroge les routeurs de son domaine de diffusion. */
  dhcpRenew(d: Dev): boolean {
    const eth = d.ifaces.get('eth0');
    if (!eth || !this.linkUp(d, eth)) return false;
    for (const e of this.domain(d.id, 'eth0')) {
      const r = this.dev(e.dev);
      const rif = r.ifaces.get(e.iface)!;
      if (r.kind !== 'router' || r.dhcpOff || !rif.ip) continue;
      const pool = [...r.dhcpPools.values()].find((p) => p.net !== undefined && p.mask !== undefined && inNet(rif.ip!.addr, p.net, p.mask));
      if (!pool || pool.net === undefined || pool.mask === undefined) continue;
      const taken = new Set<number>([...r.bindings.map((b) => b.ip), ...this.ownIpsAll()]);
      const mine = r.bindings.find((b) => b.host === d.id);
      const first = net(pool.net, pool.mask) + 1;
      const last = ((net(pool.net, pool.mask) | (~pool.mask >>> 0)) >>> 0) - 1;
      let pick = mine?.ip;
      for (let a = first; pick === undefined && a <= last; a++) {
        if (taken.has(a) || r.dhcpExcluded.some((x) => a >= x.lo && a <= x.hi)) continue;
        pick = a;
      }
      if (pick === undefined) continue;
      if (!mine) r.bindings.push({ ip: pick, host: d.id });
      d.host.ip = { addr: pick, mask: pool.mask };
      d.host.gw = pool.gw;
      d.host.dns = pool.dns;
      this.touch();
      return true;
    }
    return false;
  }
  private ownIpsAll(): number[] {
    const l: number[] = [];
    for (const d of this.devs.values()) l.push(...this.ownIps(d));
    return l;
  }
  /** Résolution de nom : le poste interroge son serveur DNS (joignable en UDP/53). */
  resolve(d: Dev, name: string): { ip: number } | { error: string } {
    const dns = d.host.dns;
    if (dns === undefined) return { error: 'Aucun serveur DNS configuré' };
    const r = this.probe(d.id, dns, 'udp', 53);
    if (!r.ok) return { error: `Délai dépassé : le serveur DNS ${n2ip(dns)} ne répond pas` };
    const server = [...this.devs.values()].find((x) => this.ownIps(x).includes(dns));
    const rec = server?.def.records?.[name.toLowerCase()];
    const n = rec ? ip2n(rec) : null;
    return n === null ? { error: `Le nom ${name} n'existe pas (NXDOMAIN)` } : { ip: n };
  }
}
