/**
 * Interpréteur de commandes des équipements : IOS (routeurs, commutateurs), PC Windows et poste Linux d'audit.
 * Les commandes se tapent comme en vrai : modes (>, #, (config), (config-if)…), abréviations (conf t, int g0/0, sh ip int br),
 * messages d'erreur IOS. Les résultats (show, ping, traceroute, nmap) sont calculés à partir de la configuration réelle.
 */
import { canonIf, inNet, ip2n, isSub, maskFromLen, maskLen, n2ip, natKey, net, parentOf, parseCidr, shortIf, validMask } from './netaddr';
import type { AclRule, Dev, Iface, Mode, NetSim, PortMatch, Probe, Route } from './netsim';
import { PORT_NAMES, SERVICE_NAMES, portName } from './netsim';

export interface CliResult { output: string; error: boolean }
class CliError extends Error {}
const fail = (m: string): never => { throw new CliError(m); };
const INVALID = "% Invalid input detected at '^' marker.";
const INCOMPLETE = '% Incomplete command.';
const pad = (s: string, n: number) => s.padEnd(n);

interface Ctx { sim: NetSim; d: Dev; a: string[]; line: string }
interface Entry { modes: Mode[]; pat: string; fn: (c: Ctx) => string | void; kinds?: ('router' | 'switch')[] }
const CONFIG_MODES: Mode[] = ['config', 'if', 'vlan', 'router', 'line', 'nacl', 'dhcp'];
const ALL: Mode[] = ['priv', ...CONFIG_MODES];

// ---------------------------------------------------------------- aides
const toks = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const uniq = <T>(l: T[]) => [...new Set(l)];

function match(pat: string[], t: string[]): { args: string[]; exact: number } | 'incomplete' | null {
  const args: string[] = [];
  let j = 0;
  let exact = 0;
  for (const p of pat) {
    const x = t[j];
    if (p === '<...>') { if (x === undefined) return 'incomplete'; args.push(t.slice(j).join(' ')); j = t.length; continue; }
    if (p.startsWith('[<')) { if (x !== undefined) { args.push(x); j++; } else args.push(''); continue; }
    if (p.startsWith('<')) { if (x === undefined) return 'incomplete'; args.push(x); j++; continue; }
    if (x === undefined) return 'incomplete';
    const xl = x.toLowerCase();
    if (!p.startsWith(xl)) return null;
    if (p === xl) exact++;
    j++;
  }
  return j === t.length ? { args, exact } : null;
}

function ifaceOf(c: Ctx): Iface[] {
  const names = c.d.ctx.ifaces ?? [];
  return names.map((n) => c.d.ifaces.get(n)!).filter(Boolean);
}
const eachIf = (c: Ctx, fn: (f: Iface) => void) => { const l = ifaceOf(c); if (!l.length) fail(INVALID); l.forEach(fn); c.sim.touch(); };
const num = (s: string, lo: number, hi: number): number => {
  const n = Number(s);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : fail(INVALID);
};
const ipArg = (s: string): number => ip2n(s) ?? fail(INVALID);
const maskArg = (s: string): number => { const m = ip2n(s); return m !== null && validMask(m) ? m : fail(INVALID); };

function parseVlanList(s: string): number[] {
  const out: number[] = [];
  for (const part of s.split(',')) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return fail(INVALID);
    const a = num(m[1], 1, 4094), b = m[2] ? num(m[2], 1, 4094) : a;
    for (let v = a; v <= b; v++) out.push(v);
  }
  return out;
}
export function compressVlans(v: number[]): string {
  const s = [...new Set(v)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    parts.push(j > i ? `${s[i]}-${s[j]}` : String(s[i]));
    i = j;
  }
  return parts.join(',');
}
function expandRange(sim: NetSim, d: Dev, spec: string): string[] {
  const out: string[] = [];
  for (const seg of spec.split(',')) {
    const m = seg.trim().replace(/\s*-\s*/, '-').match(/^([a-zA-Z]+)(\d+\/)?(\d+)(?:-(?:[a-zA-Z]+)?(?:\d+\/)?(\d+))?$/);
    if (!m) return fail(INVALID);
    const base = canonIf(`${m[1]}${m[2] ?? ''}${m[3]}`);
    if (!base) return fail(INVALID);
    const prefix = base.slice(0, base.length - m[3].length);
    const a = Number(m[3]), b = m[4] ? Number(m[4]) : a;
    for (let n = a; n <= b; n++) { const nm = `${prefix}${n}`; if (!d.ifaces.has(nm)) return fail(INVALID); out.push(nm); }
  }
  void sim;
  return out;
}

// ---------------------------------------------------------------- ACL
const parseAddr = (t: string[], i: number, std: boolean): [{ net: number; wild: number }, string, number] => {
  const w = (t[i] ?? '').toLowerCase();
  if (w === 'any') return [{ net: 0, wild: 0xffffffff }, 'any', i + 1];
  if (w === 'host') { const n = ipArg(t[i + 1] ?? ''); return [{ net: n, wild: 0 }, `host ${n2ip(n)}`, i + 2]; }
  const n = ipArg(w);
  const wn = ip2n(t[i + 1] ?? '');
  if (wn !== null) return [{ net: n, wild: wn }, `${n2ip(n)} ${n2ip(wn)}`, i + 2];
  if (std) return [{ net: n, wild: 0 }, `host ${n2ip(n)}`, i + 1];
  return fail(INVALID);
};
const parsePort = (t: string[], i: number): [PortMatch | undefined, string, number] => {
  const op = (t[i] ?? '').toLowerCase();
  if (!['eq', 'gt', 'lt', 'range'].includes(op)) return [undefined, '', i];
  const p = (s: string): number => PORT_NAMES[s.toLowerCase()] ?? (/^\d+$/.test(s) ? num(s, 0, 65535) : fail(INVALID));
  const a = p(t[i + 1] ?? '');
  if (op === 'range') { const b = p(t[i + 2] ?? ''); return [{ op: 'range', a, b }, `range ${portName(a)} ${portName(b)}`, i + 3]; }
  return [{ op: op as 'eq' | 'gt' | 'lt', a }, `${op} ${portName(a)}`, i + 2];
};
function parseRule(type: 'standard' | 'extended', t: string[], seq: number): AclRule {
  const action = t[0]?.toLowerCase();
  if (action !== 'permit' && action !== 'deny') return fail(INVALID);
  const base = { seq, action: action as 'permit' | 'deny', hits: 0 };
  if (type === 'standard') {
    const [src, st, i] = parseAddr(t, 1, true);
    if (t[i] && t[i].toLowerCase() !== 'log') fail(INVALID);
    return { ...base, proto: 'ip', src, dst: { net: 0, wild: 0xffffffff }, text: `${action} ${st}${t[i] ? ' log' : ''}` };
  }
  const proto = (t[1] ?? '').toLowerCase();
  if (!['ip', 'tcp', 'udp', 'icmp'].includes(proto)) return fail(INVALID);
  const L4 = proto === 'tcp' || proto === 'udp';
  let [src, text, i] = parseAddr(t, 2, false);
  const parts = [action, proto, text];
  let sport: PortMatch | undefined, dport: PortMatch | undefined;
  if (L4) { const [m, mt, j] = parsePort(t, i); sport = m; if (mt) parts.push(mt); i = j; }
  const [dst, dt, k] = parseAddr(t, i, false);
  parts.push(dt);
  i = k;
  if (L4) { const [m, mt, j] = parsePort(t, i); dport = m; if (mt) parts.push(mt); i = j; }
  let est = false, log = false;
  for (; i < t.length; i++) {
    const w = t[i].toLowerCase();
    if (w === 'established' && proto === 'tcp') { est = true; parts.push(w); }
    else if (w === 'log' || w === 'log-input') { log = true; parts.push('log'); }
    else if (proto === 'icmp' && /^(echo|echo-reply|unreachable|time-exceeded|host-unreachable|net-unreachable)$/.test(w)) parts.push(w);
    else fail(INVALID);
  }
  return { ...base, proto: proto as AclRule['proto'], src, dst, sport, dport, est, log, text: parts.join(' ') };
}
function addRule(c: Ctx, name: string, type: 'standard' | 'extended', t: string[]) {
  const acls = c.d.acls;
  const acl = acls.get(name) ?? { name, type, rules: [] as AclRule[] };
  if (acl.type !== type) fail(INVALID);
  let seq = (acl.rules.at(-1)?.seq ?? 0) + 10;
  let body = t;
  if (/^\d+$/.test(t[0] ?? '')) { seq = Number(t[0]); body = t.slice(1); }
  acl.rules.push(parseRule(type, body, seq));
  acl.rules.sort((a, b) => a.seq - b.seq);
  acls.set(name, acl);
  c.sim.touch();
}

// ---------------------------------------------------------------- commandes IOS
const CONFIG_ACCEPT = ['spanning-tree', 'logging', 'ntp', 'snmp-server', 'cdp', 'lldp', 'ip http', 'ip cef', 'ip classless', 'ip subnet-zero', 'clock', 'boot', 'license', 'mls', 'errdisable', 'ip dhcp snooping', 'ip arp inspection', 'login block-for', 'security passwords', 'aaa', 'ip name-server', 'ipv6 cef', 'archive', 'vtp', 'privilege', 'key chain', 'ip device tracking', 'ip tcp', 'dot1x', 'mac address-table', 'radius-server', 'tacacs-server', 'service timestamps', 'service password-encryption', 'ip domain', 'ip ssh', 'ip icmp', 'banner', 'ip multicast-routing', 'ip routing'];
const IF_ACCEPT = ['duplex', 'speed', 'mtu', 'bandwidth', 'cdp', 'lldp', 'spanning-tree', 'storm-control', 'ip dhcp snooping', 'ip arp inspection', 'switchport nonegotiate', 'switchport trunk encapsulation', 'switchport voice', 'mls', 'power', 'load-interval', 'keepalive', 'clock rate', 'ip proxy-arp', 'ip redirects', 'ip unreachables', 'ip verify', 'delay', 'logging', 'macro', 'auto', 'srr-queue', 'priority-queue', 'ipv6 nd', 'ip helper-address', 'ip mtu', 'ip directed-broadcast', 'ip pim', 'no ip proxy-arp', 'no ip redirects', 'no ip unreachables', 'no ip directed-broadcast', 'no cdp enable', 'no lldp transmit', 'no lldp receive'];
const LINE_ACCEPT = ['exec-timeout', 'logging synchronous', 'privilege', 'history', 'session-timeout', 'stopbits', 'speed', 'flowcontrol', 'length', 'width', 'timeout login', 'absolute-timeout'];

function isSwitchPort(c: Ctx, f: Iface) { return c.d.kind === 'switch' && !f.name.startsWith('Vlan'); }
function needSwitchPort(c: Ctx, f: Iface) { if (!isSwitchPort(c, f)) fail(INVALID); }
function maskedSecret(): string { return '5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0'; }
function setMisc(d: Dev, line: string, key = line) {
  d.misc = d.misc.filter((l) => !l.startsWith(key));
  d.misc.push(line);
}

const ENTRIES: Entry[] = [];
const def = (modes: Mode[], pat: string, fn: Entry['fn'], kinds?: Entry['kinds']) => ENTRIES.push({ modes, pat, fn, kinds });

// ---- exécution privilégiée
def(['priv'], 'enable', (c) => { c.d.user = false; });
def(['priv'], 'disable', (c) => { c.d.user = true; });
def(['priv'], 'configure terminal', (c) => { c.d.mode = 'config'; c.d.ctx = {}; return 'Enter configuration commands, one per line.  End with CNTL/Z.'; });
def(['priv'], 'configure', (c) => { c.d.mode = 'config'; c.d.ctx = {}; return 'Enter configuration commands, one per line.  End with CNTL/Z.'; });
def(['priv'], 'terminal length <n>', () => undefined);
def(['priv'], 'write memory', () => 'Building configuration...\n[OK]');
def(['priv'], 'write', () => 'Building configuration...\n[OK]');
def(['priv'], 'copy running-config startup-config', () => 'Destination filename [startup-config]?\nBuilding configuration...\n[OK]');
def(['priv'], 'show running-config', (c) => runningConfig(c.sim, c.d));
def(['priv'], 'show startup-config', (c) => runningConfig(c.sim, c.d));
def(['priv'], 'show ip interface brief', (c) => ipIntBrief(c.sim, c.d));
def(['priv'], 'show ipv6 interface brief', (c) => ipv6IntBrief(c.d));
def(['priv'], 'show vlan brief', (c) => vlanBrief(c.d), ['switch']);
def(['priv'], 'show vlan', (c) => vlanBrief(c.d), ['switch']);
def(['priv'], 'show interfaces trunk', (c) => trunkInfo(c.sim, c.d), ['switch']);
def(['priv'], 'show ip route [<x>]', (c) => showRoute(c.sim, c.d, c.a[0]), ['router', 'switch']);
def(['priv'], 'show ip ospf neighbor', (c) => ospfNeighbors(c.sim, c.d));
def(['priv'], 'show ip protocols', (c) => ipProtocols(c.sim, c.d));
def(['priv'], 'show access-lists [<x>]', (c) => showAcl(c.d, c.a[0]));
def(['priv'], 'show ip access-lists [<x>]', (c) => showAcl(c.d, c.a[0]));
def(['priv'], 'show ip nat translations', (c) => natTranslations(c.d));
def(['priv'], 'show ip dhcp binding', (c) => dhcpBindings(c.d));
def(['priv'], 'show ip ssh', (c) => (c.d.misc.some((l) => l.startsWith('crypto key')) ? 'SSH Enabled - version 2.0' : 'SSH Disabled - version 2.0\n%Please create RSA keys to enable SSH (of at least 768 bits size) to enable SSH v2.'));
def(['priv'], 'show port-security [<x>] [<y>]', (c) => portSecurity(c, c.a[1] || c.a[0]));
def(['priv'], 'show ip interface <x>', (c) => ipIntDetail(c));
def(['priv'], 'ping <dst> [<k>] [<src>]', (c) => iosPing(c));
def(['priv'], 'traceroute <dst>', (c) => iosTrace(c));
def(['priv'], 'clear access-list counters [<x>]', (c) => { for (const a of c.d.acls.values()) for (const r of a.rules) r.hits = 0; });
def(['priv'], 'clear ip nat translation <...>', (c) => { c.d.natTable = []; });

// ---- configuration globale
def(['config'], 'hostname <name>', (c) => { c.d.hostname = c.a[0]; });
def(['config'], 'enable secret <...>', (c) => { setMisc(c.d, `enable secret ${maskedSecret()}`, 'enable secret'); });
def(['config'], 'enable password <...>', (c) => { setMisc(c.d, 'enable password 7 0822455D0A16', 'enable password'); });
def(['config'], 'no ip domain-lookup', (c) => { setMisc(c.d, 'no ip domain-lookup'); });
def(['config'], 'ip domain-name <name>', (c) => { setMisc(c.d, `ip domain-name ${c.a[0]}`, 'ip domain-name'); });
def(['config'], 'username <u> secret <...>', (c) => { setMisc(c.d, `username ${c.a[0]} secret ${maskedSecret()}`, `username ${c.a[0]} `); });
def(['config'], 'username <u> privilege <p> secret <...>', (c) => { setMisc(c.d, `username ${c.a[0]} privilege ${c.a[1]} secret ${maskedSecret()}`, `username ${c.a[0]} `); });
def(['config'], 'username <u> password <...>', (c) => { setMisc(c.d, `username ${c.a[0]} password 7 0822455D0A16`, `username ${c.a[0]} `); });
def(['config'], 'crypto key generate rsa [<m>] [<n>]', (c) => {
  if (!c.d.misc.some((l) => l.startsWith('ip domain-name'))) fail('% Please define a domain-name first.');
  setMisc(c.d, 'crypto key generate rsa');
  return `The name for the keys will be: ${c.d.hostname}\n% The key modulus size is 2048 bits\n% Generating 2048 bit RSA keys, keys will be non-exportable...[OK]`;
});
def(['config'], 'ip routing', (c) => { c.d.ipRouting = true; c.sim.touch(); }, ['switch']);
def(['config'], 'no ip routing', (c) => { if (c.d.kind === 'switch') c.d.ipRouting = false; c.sim.touch(); }, ['switch']);
def(['config'], 'ip default-gateway <ip>', (c) => { c.d.gateway = ipArg(c.a[0]); c.sim.touch(); }, ['switch']);
def(['config'], 'service dhcp', (c) => { c.d.dhcpOff = false; });
def(['config'], 'no service dhcp', (c) => { c.d.dhcpOff = true; });
def(['config'], 'ipv6 unicast-routing', (c) => { c.d.ipv6Routing = true; });
def(['config'], 'no ipv6 unicast-routing', (c) => { c.d.ipv6Routing = false; });
def(['config'], 'ipv6 route <...>', (c) => { if (!c.d.v6routes.includes(c.a[0])) c.d.v6routes.push(c.a[0]); });
def(['config'], 'no ipv6 route <...>', (c) => { c.d.v6routes = c.d.v6routes.filter((r) => r !== c.a[0]); });

def(['config'], 'vlan <id>', (c) => {
  if (c.d.kind !== 'switch') fail(INVALID);
  const id = num(c.a[0], 1, 4094);
  if (!c.d.vlans.has(id)) c.d.vlans.set(id, `VLAN${String(id).padStart(4, '0')}`);
  c.d.mode = 'vlan';
  c.d.ctx = { vlan: id };
  c.sim.touch();
}, ['switch']);
def(['config'], 'no vlan <id>', (c) => { const id = num(c.a[0], 1, 4094); if (id === 1) fail('%Default VLAN 1 may not be deleted.'); c.d.vlans.delete(id); c.sim.touch(); }, ['switch']);

function enterInterface(c: Ctx, names: string[]) {
  c.d.mode = 'if';
  c.d.ctx = { ifaces: names };
  c.sim.touch();
}
def(['config', 'if'], 'interface range <...>', (c) => enterInterface(c, expandRange(c.sim, c.d, c.a[0])));
def(['config', 'if'], 'interface <if>', (c) => {
  const name = canonIf(c.a[0].replace(/\s+/g, '')) ?? fail(INVALID);
  const d = c.d;
  if (!d.ifaces.has(name)) {
    if (isSub(name) && d.kind === 'router' && d.ifaces.has(parentOf(name))) c.sim.ensureIf(d, name);
    else if (name.startsWith('Vlan') && d.kind === 'switch') c.sim.ensureIf(d, name);
    else if (name.startsWith('Loopback')) c.sim.ensureIf(d, name);
    else if (d.kind === 'router' && /^(GigabitEthernet|FastEthernet|Serial)\d+(\/\d+){1,2}$/.test(name)) c.sim.ensureIf(d, name);
    else fail(INVALID);
  }
  enterInterface(c, [name]);
});
def(['config'], 'ip route <net> <mask> <via> [<ad>]', (c) => {
  if (!c.sim.canRoute(c.d)) fail(INVALID);
  const n = ipArg(c.a[0]), m = maskArg(c.a[1]);
  if (net(n, m) !== n) fail('%Inconsistent address and mask');
  const ad = c.a[3] ? num(c.a[3], 1, 255) : 1;
  const via = ip2n(c.a[2]);
  let r;
  if (via !== null) r = { net: n, mask: m, via, ad };
  else if (c.a[2].toLowerCase() === 'null0') r = { net: n, mask: m, null0: true, ad };
  else { const i = canonIf(c.a[2]); if (!i || !c.d.ifaces.has(i)) return fail(INVALID); r = { net: n, mask: m, iface: i, ad }; }
  c.d.routes = c.d.routes.filter((x) => !(x.net === n && x.mask === m && x.via === r.via && x.iface === r.iface && x.null0 === r.null0));
  c.d.routes.push(r);
  c.sim.touch();
}, ['router', 'switch']);
def(['config'], 'no ip route <net> <mask> [<via>]', (c) => {
  const n = ipArg(c.a[0]), m = maskArg(c.a[1]);
  const via = c.a[2] ? ip2n(c.a[2]) : undefined;
  const before = c.d.routes.length;
  c.d.routes = c.d.routes.filter((x) => !(x.net === n && x.mask === m && (!c.a[2] || (via !== null ? x.via === via : (x.null0 && c.a[2].toLowerCase() === 'null0') || x.iface === canonIf(c.a[2])))));
  if (c.d.routes.length === before) return '%No matching route to delete';
  c.sim.touch();
});
def(['config'], 'router ospf <pid>', (c) => {
  if (!c.sim.canRoute(c.d)) fail(INVALID);
  const pid = num(c.a[0], 1, 65535);
  c.d.ospf ??= { pid, nets: [], passive: new Set(), passiveDefault: false, defOrig: false, defAlways: false, redistC: false, redistS: false };
  c.d.mode = 'router';
  c.d.ctx = {};
  c.sim.touch();
}, ['router', 'switch']);
def(['config'], 'no router ospf <pid>', (c) => { c.d.ospf = undefined; c.sim.touch(); });
def(['config'], 'access-list <n> <...>', (c) => {
  const n = Number(c.a[0]);
  if (!Number.isInteger(n)) fail(INVALID);
  const type = (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999) ? 'standard' : (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699) ? 'extended' : fail(INVALID);
  addRule(c, String(n), type, toks(c.a[1]));
});
def(['config'], 'no access-list <n>', (c) => { c.d.acls.delete(c.a[0]); c.sim.touch(); });
def(['config'], 'ip access-list <type> <name>', (c) => {
  const t = c.a[0].toLowerCase();
  const type = 'standard'.startsWith(t) ? 'standard' : 'extended'.startsWith(t) ? 'extended' : fail(INVALID);
  const cur = c.d.acls.get(c.a[1]);
  if (cur && cur.type !== type) fail(INVALID);
  if (!cur) c.d.acls.set(c.a[1], { name: c.a[1], type, rules: [] });
  c.d.mode = 'nacl';
  c.d.ctx = { acl: c.a[1] };
  c.sim.touch();
});
def(['config'], 'no ip access-list <type> <name>', (c) => { c.d.acls.delete(c.a[1]); c.sim.touch(); });
def(['config'], 'ip dhcp pool <name>', (c) => {
  if (c.d.kind !== 'router') fail(INVALID);
  if (!c.d.dhcpPools.has(c.a[0])) c.d.dhcpPools.set(c.a[0], { name: c.a[0] });
  c.d.mode = 'dhcp';
  c.d.ctx = { dhcp: c.a[0] };
}, ['router']);
def(['config'], 'ip dhcp excluded-address <lo> [<hi>]', (c) => {
  const lo = ipArg(c.a[0]);
  const hi = c.a[1] ? ipArg(c.a[1]) : lo;
  if (hi < lo) fail(INVALID);
  c.d.dhcpExcluded.push({ lo, hi });
}, ['router']);
def(['config'], 'ip nat inside source list <acl> interface <if> overload', (c) => {
  const i = canonIf(c.a[1]) ?? fail(INVALID);
  if (!c.d.ifaces.has(i)) fail(INVALID);
  c.d.natRules = c.d.natRules.filter((r) => r.acl !== c.a[0]);
  c.d.natRules.push({ acl: c.a[0], iface: i });
  c.sim.touch();
}, ['router']);
def(['config'], 'no ip nat inside source list <acl> interface <if> overload', (c) => { c.d.natRules = c.d.natRules.filter((r) => r.acl !== c.a[0]); c.sim.touch(); });
def(['config'], 'line vty <a> <b>', (c) => { c.d.mode = 'line'; c.d.ctx = { line: 'vty' }; });
def(['config'], 'line console <n>', (c) => { c.d.mode = 'line'; c.d.ctx = { line: 'console' }; });
def(['config'], 'banner motd <...>', (c) => { setMisc(c.d, `banner motd ${c.a[0]}`, 'banner motd'); });

// ---- interface
def(['if'], 'description <...>', (c) => eachIf(c, (f) => { f.desc = c.a[0]; }));
def(['if'], 'no description', (c) => eachIf(c, (f) => { f.desc = undefined; }));
def(['if'], 'shutdown', (c) => eachIf(c, (f) => { f.admin = false; }));
def(['if'], 'no shutdown', (c) => eachIf(c, (f) => { f.admin = true; }));
def(['if'], 'ip address <a> <m>', (c) => eachIf(c, (f) => {
  if (isSwitchPort(c, f)) fail(INVALID);
  const a = ipArg(c.a[0]), m = maskArg(c.a[1]);
  const len = maskLen(m);
  if (len < 31 && (net(a, m) === a || (a | (~m >>> 0)) >>> 0 === a)) fail(`Bad mask /${len} for address ${n2ip(a)}`);
  for (const o of c.d.ifaces.values()) {
    if (o === f || !o.ip) continue;
    const mm = maskFromLen(Math.min(len, maskLen(o.ip.mask)));
    if (net(a, mm) === net(o.ip.addr, mm)) fail(`% ${n2ip(net(a, m))} overlaps with ${o.name}`);
  }
  f.ip = { addr: a, mask: m };
}));
def(['if'], 'no ip address', (c) => eachIf(c, (f) => { f.ip = undefined; }));
def(['if'], 'ipv6 address <a>', (c) => eachIf(c, (f) => { if (!/^[0-9a-f:]+\/\d{1,3}$/i.test(c.a[0]) || !c.a[0].includes(':')) fail(INVALID); if (!f.ipv6.includes(c.a[0])) f.ipv6.push(c.a[0]); }));
def(['if'], 'no ipv6 address <a>', (c) => eachIf(c, (f) => { f.ipv6 = f.ipv6.filter((x) => x !== c.a[0]); }));
def(['if'], 'ipv6 enable', (c) => eachIf(c, (f) => { if (!f.extra.includes('ipv6 enable')) f.extra.push('ipv6 enable'); }));
def(['if'], 'switchport mode access', (c) => eachIf(c, (f) => { needSwitchPort(c, f); f.mode = 'access'; }));
def(['if'], 'switchport mode trunk', (c) => eachIf(c, (f) => { needSwitchPort(c, f); f.mode = 'trunk'; }));
def(['if'], 'switchport mode dynamic <m>', (c) => eachIf(c, (f) => { needSwitchPort(c, f); f.mode = 'trunk'; }));
def(['if'], 'switchport access vlan <id>', (c) => eachIf(c, (f) => { needSwitchPort(c, f); f.vlan = num(c.a[0], 1, 4094); }));
def(['if'], 'no switchport access vlan', (c) => eachIf(c, (f) => { f.vlan = 1; }));
def(['if'], 'switchport trunk native vlan <id>', (c) => eachIf(c, (f) => { needSwitchPort(c, f); f.native = num(c.a[0], 1, 4094); }));
def(['if'], 'switchport trunk allowed vlan <...>', (c) => eachIf(c, (f) => {
  needSwitchPort(c, f);
  const t = toks(c.a[0]);
  const w = t[0].toLowerCase();
  if (w === 'all') { f.allowed = 'all'; return; }
  const cur = f.allowed === 'all' ? Array.from({ length: 4094 }, (_, i) => i + 1) : f.allowed;
  if (w === 'add') f.allowed = uniq([...cur, ...parseVlanList(t[1] ?? '')]).sort((a, b) => a - b);
  else if (w === 'remove') { const rm = new Set(parseVlanList(t[1] ?? '')); f.allowed = cur.filter((v) => !rm.has(v)); }
  else if (w === 'none') f.allowed = [];
  else if (w === 'except') { const ex = new Set(parseVlanList(t[1] ?? '')); f.allowed = Array.from({ length: 4094 }, (_, i) => i + 1).filter((v) => !ex.has(v)); }
  else f.allowed = uniq(parseVlanList(t.join(''))).sort((a, b) => a - b);
}));
def(['if'], 'no switchport trunk allowed vlan', (c) => eachIf(c, (f) => { f.allowed = 'all'; }));
def(['if'], 'switchport port-security', (c) => eachIf(c, (f) => { needSwitchPort(c, f); f.portSec ??= { max: 1, violation: 'shutdown', sticky: false }; }));
def(['if'], 'switchport port-security maximum <n>', (c) => eachIf(c, (f) => { if (!f.portSec) fail('Command rejected: FastEthernet is not a secure port.'); f.portSec!.max = num(c.a[0], 1, 132); }));
def(['if'], 'switchport port-security violation <v>', (c) => eachIf(c, (f) => { if (!f.portSec) fail('Command rejected: FastEthernet is not a secure port.'); f.portSec!.violation = c.a[0].toLowerCase(); }));
def(['if'], 'switchport port-security mac-address sticky', (c) => eachIf(c, (f) => { if (!f.portSec) fail('Command rejected: FastEthernet is not a secure port.'); f.portSec!.sticky = true; }));
def(['if'], 'encapsulation dot1q <id> [<native>]', (c) => eachIf(c, (f) => {
  if (c.d.kind !== 'router' || !isSub(f.name)) fail(INVALID);
  f.encap = { vlan: num(c.a[0], 1, 4094), native: (c.a[1] ?? '').toLowerCase() === 'native' };
}));
def(['if'], 'ip access-group <acl> <dir>', (c) => eachIf(c, (f) => {
  const dir = c.a[1].toLowerCase();
  if (dir !== 'in' && dir !== 'out') fail(INVALID);
  if (dir === 'in') f.aclIn = c.a[0]; else f.aclOut = c.a[0];
}));
def(['if'], 'no ip access-group <acl> <dir>', (c) => eachIf(c, (f) => { if (c.a[1].toLowerCase() === 'in') f.aclIn = undefined; else f.aclOut = undefined; }));
def(['if'], 'ip nat <side>', (c) => eachIf(c, (f) => { const s = c.a[0].toLowerCase(); if (s !== 'inside' && s !== 'outside') return fail(INVALID); f.nat = s; }));
def(['if'], 'no ip nat <side>', (c) => eachIf(c, (f) => { f.nat = undefined; }));
def(['if'], 'ip ospf <pid> area <a>', (c) => eachIf(c, (f) => {
  c.d.ospf ??= { pid: num(c.a[0], 1, 65535), nets: [], passive: new Set(), passiveDefault: false, defOrig: false, defAlways: false, redistC: false, redistS: false };
  f.ospfArea = num(c.a[1], 0, 4294967295);
}));
def(['if'], 'ip ospf cost <n>', () => undefined);
def(['if'], 'ip helper-address <ip>', (c) => eachIf(c, (f) => { f.extra = f.extra.filter((x) => !x.startsWith('ip helper-address')); f.extra.push(`ip helper-address ${c.a[0]}`); }));

// ---- VLAN, OSPF, ligne, ACL nommée, DHCP
def(['vlan'], 'name <n>', (c) => { c.d.vlans.set(c.d.ctx.vlan!, c.a[0]); });
def(['router'], 'router-id <ip>', (c) => { c.d.ospf!.rid = ipArg(c.a[0]); c.sim.touch(); });
def(['router'], 'network <net> <wild> area <a>', (c) => {
  const n = ipArg(c.a[0]), w = ipArg(c.a[1]);
  if (!validMask((~w) >>> 0)) fail(INVALID);
  c.d.ospf!.nets = c.d.ospf!.nets.filter((x) => !(x.net === n && x.wild === w));
  c.d.ospf!.nets.push({ net: n, wild: w, area: num(c.a[2], 0, 4294967295) });
  c.sim.touch();
});
def(['router'], 'no network <net> <wild> area <a>', (c) => { const n = ipArg(c.a[0]), w = ipArg(c.a[1]); c.d.ospf!.nets = c.d.ospf!.nets.filter((x) => !(x.net === n && x.wild === w)); c.sim.touch(); });
def(['router'], 'passive-interface default', (c) => { c.d.ospf!.passiveDefault = true; c.sim.touch(); });
def(['router'], 'passive-interface <if>', (c) => { const i = canonIf(c.a[0]) ?? fail(INVALID); c.d.ospf!.passive.add(i); c.d.ospf!.passive.delete(`no:${i}`); c.sim.touch(); });
def(['router'], 'no passive-interface <if>', (c) => { const i = canonIf(c.a[0]) ?? fail(INVALID); c.d.ospf!.passive.delete(i); if (c.d.ospf!.passiveDefault) c.d.ospf!.passive.add(`no:${i}`); c.sim.touch(); });
def(['router'], 'default-information originate [<always>]', (c) => { c.d.ospf!.defOrig = true; c.d.ospf!.defAlways = c.a[0].toLowerCase() === 'always'; c.sim.touch(); });
def(['router'], 'redistribute <what> [<...>]', (c) => { const w = c.a[0].toLowerCase(); if (w.startsWith('c')) c.d.ospf!.redistC = true; else if (w.startsWith('s')) c.d.ospf!.redistS = true; else fail(INVALID); c.sim.touch(); });
def(['router'], 'auto-cost reference-bandwidth <n>', () => undefined);
def(['line'], 'transport input <...>', (c) => { c.d.vty.transport = toks(c.a[0]).map((x) => x.toLowerCase()); });
def(['line'], 'login local', (c) => { c.d.vty.login = 'local'; });
def(['line'], 'login', (c) => { c.d.vty.login = 'login'; });
def(['line'], 'password <...>', (c) => { c.d.vty.password = true; });
def(['line'], 'access-class <acl> in', (c) => { c.d.vty.aclIn = c.a[0]; });
def(['line'], 'no access-class <acl> in', (c) => { c.d.vty.aclIn = undefined; });
def(['nacl'], 'permit <...>', (c) => addRule(c, c.d.ctx.acl!, c.d.acls.get(c.d.ctx.acl!)!.type, ['permit', ...toks(c.a[0])]));
def(['nacl'], 'deny <...>', (c) => addRule(c, c.d.ctx.acl!, c.d.acls.get(c.d.ctx.acl!)!.type, ['deny', ...toks(c.a[0])]));
def(['nacl'], 'remark <...>', () => undefined);
def(['nacl'], 'no <seq>', (c) => { const a = c.d.acls.get(c.d.ctx.acl!)!; a.rules = a.rules.filter((r) => String(r.seq) !== c.a[0]); c.sim.touch(); });
def(['nacl'], '<seq> <...>', (c) => { if (!/^\d+$/.test(c.a[0])) fail(INVALID); addRule(c, c.d.ctx.acl!, c.d.acls.get(c.d.ctx.acl!)!.type, [c.a[0], ...toks(c.a[1])]); });
def(['dhcp'], 'network <net> <mask>', (c) => { const p = c.d.dhcpPools.get(c.d.ctx.dhcp!)!; p.net = ipArg(c.a[0]); p.mask = maskArg(c.a[1]); c.sim.touch(); });
def(['dhcp'], 'default-router <ip>', (c) => { c.d.dhcpPools.get(c.d.ctx.dhcp!)!.gw = ipArg(c.a[0]); });
def(['dhcp'], 'dns-server <ip> [<ip2>]', (c) => { c.d.dhcpPools.get(c.d.ctx.dhcp!)!.dns = ipArg(c.a[0]); });
def(['dhcp'], 'lease <...>', (c) => { c.d.dhcpPools.get(c.d.ctx.dhcp!)!.lease = c.a[0]; });
def(['dhcp'], 'domain-name <n>', () => undefined);

// ---- navigation (tous modes)
def(ALL, 'exit', (c) => {
  const d = c.d;
  if (d.mode === 'priv') { d.user = false; return; }
  d.mode = d.mode === 'config' ? 'priv' : 'config';
  d.ctx = {};
});
def(ALL, 'end', (c) => { c.d.mode = 'priv'; c.d.ctx = {}; });
def(CONFIG_MODES, 'do <...>', (c) => {
  const saved = { mode: c.d.mode, ctx: c.d.ctx };
  c.d.mode = 'priv';
  try { return execIos(c.sim, c.d, c.a[0]).output; } finally { c.d.mode = saved.mode; c.d.ctx = saved.ctx; }
});

function candidates(d: Dev, t: string[]): { entry: Entry; m: ReturnType<typeof match> }[] {
  const mode: Mode = d.user ? 'priv' : d.mode;
  const out: { entry: Entry; m: ReturnType<typeof match> }[] = [];
  for (const e of ENTRIES) {
    if (!e.modes.includes(mode)) continue;
    if (e.kinds && !e.kinds.includes(d.kind as 'router' | 'switch')) continue;
    out.push({ entry: e, m: match(e.pat.split(' '), t) });
  }
  return out;
}

function execIos(sim: NetSim, d: Dev, line: string): CliResult {
  const t = toks(line);
  if (!t.length) return { output: '', error: false };
  const w0 = t[0].toLowerCase();
  const mode: Mode = d.user ? 'priv' : d.mode;
  if (d.user && !['enable', 'show', 'ping', 'traceroute', 'exit', 'ena', 'sh', 'pi'].some((x) => x.startsWith(w0) || w0 === x) && !'show'.startsWith(w0)) return { output: INVALID, error: true };
  let found = candidates(d, t).filter((x) => x.m && x.m !== 'incomplete') as { entry: Entry; m: { args: string[]; exact: number } }[];
  if (!found.length && !d.user && !['priv', 'config'].includes(d.mode)) {
    const saved = { mode: d.mode, ctx: d.ctx };
    d.mode = 'config';
    d.ctx = {};
    const global = candidates(d, t).filter((x) => x.m && x.m !== 'incomplete') as { entry: Entry; m: { args: string[]; exact: number } }[];
    if (global.length) found = global;
    else { d.mode = saved.mode; d.ctx = saved.ctx; }
  }
  try {
    if (!found.length) {
      if (candidates(d, t).some((x) => x.m === 'incomplete')) fail(INCOMPLETE);
      // commandes tolérées : enregistrées telles quelles dans la configuration
      const low = line.trim().toLowerCase();
      const neg = low.startsWith('no ');
      const body = neg ? low.slice(3) : low;
      if (mode === 'config' && CONFIG_ACCEPT.some((p) => body.startsWith(p))) {
        if (neg) d.misc = d.misc.filter((l) => l !== body);
        else setMisc(d, line.trim());
        return { output: '', error: false };
      }
      if (mode === 'config' && neg) { d.misc = d.misc.filter((l) => l !== body); return { output: '', error: false }; }
      if (mode === 'if' && IF_ACCEPT.some((p) => body.startsWith(p))) {
        for (const f of ifaceOf({ sim, d, a: [], line })) { f.extra = f.extra.filter((l) => l !== line.trim()); if (!neg) f.extra.push(line.trim()); }
        return { output: '', error: false };
      }
      if (mode === 'line' && LINE_ACCEPT.some((p) => body.startsWith(p))) { if (!neg) d.lineExtra = [...d.lineExtra.filter((l) => l !== line.trim()), line.trim()]; return { output: '', error: false }; }
      if (mode === 'if' && neg) { for (const f of ifaceOf({ sim, d, a: [], line })) f.extra = f.extra.filter((l) => l !== body); return { output: '', error: false }; }
      fail(INVALID);
    }
    found.sort((a, b) => b.m.exact - a.m.exact);
    const { entry, m } = found[0];
    const out = entry.fn({ sim, d, a: m.args, line });
    return { output: out ?? '', error: false };
  } catch (e) {
    if (e instanceof CliError) return { output: e.message, error: true };
    throw e;
  }
}

// ---------------------------------------------------------------- sorties show
function sortedIfaces(d: Dev): Iface[] {
  return [...d.ifaces.values()].sort((a, b) => natKey(a.name).localeCompare(natKey(b.name)));
}
function ifStatus(sim: NetSim, d: Dev, f: Iface): [string, string] {
  if (!f.admin) return ['administratively down', 'down'];
  return sim.linkUp(d, f) ? ['up', 'up'] : ['down', 'down'];
}
function ipIntBrief(sim: NetSim, d: Dev): string {
  const rows = [`${pad('Interface', 23)}${pad('IP-Address', 16)}OK? Method Status                Protocol`];
  for (const f of sortedIfaces(d)) {
    const [s, p] = ifStatus(sim, d, f);
    rows.push(`${pad(f.name, 23)}${pad(f.ip ? n2ip(f.ip.addr) : 'unassigned', 16)}YES ${pad(f.ip ? 'manual' : 'unset', 7)}${pad(s, 22)}${p}`);
  }
  return rows.join('\n');
}
function ipv6IntBrief(d: Dev): string {
  const rows: string[] = [];
  for (const f of sortedIfaces(d)) {
    if (!f.ipv6.length && !f.extra.includes('ipv6 enable')) continue;
    rows.push(`${pad(f.name, 23)}[${f.admin ? 'up/up' : 'administratively down/down'}]`);
    for (const a of f.ipv6) rows.push(`    ${a.split('/')[0].toUpperCase()}`);
  }
  return rows.length ? rows.join('\n') : '';
}
function ipIntDetail(c: Ctx): string {
  const i = canonIf(c.a[0]);
  const f = i ? c.d.ifaces.get(i) : undefined;
  if (!f) return fail(INVALID);
  const [s, p] = ifStatus(c.sim, c.d, f);
  const L = [`${f.name} is ${s}, line protocol is ${p}`];
  if (f.ip) L.push(`  Internet address is ${n2ip(f.ip.addr)}/${maskLen(f.ip.mask)}`);
  L.push(`  Outgoing access list is ${f.aclOut ?? 'not set'}`, `  Inbound  access list is ${f.aclIn ?? 'not set'}`);
  return L.join('\n');
}
function vlanBrief(d: Dev): string {
  const L = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
  const ports = (v: number) => sortedIfaces(d).filter((f) => !f.name.startsWith('Vlan') && f.mode === 'access' && f.vlan === v).map((f) => shortIf(f.name));
  for (const [id, name] of [...d.vlans].sort((a, b) => a[0] - b[0])) L.push(`${pad(String(id), 5)}${pad(name, 33)}${pad('active', 10)}${ports(id).join(', ')}`);
  L.push('1002 fddi-default                     act/unsup', '1003 token-ring-default               act/unsup', '1004 fddinet-default                  act/unsup', '1005 trnet-default                    act/unsup');
  return L.join('\n');
}
function trunkInfo(sim: NetSim, d: Dev): string {
  const tr = sortedIfaces(d).filter((f) => f.mode === 'trunk' && !f.name.startsWith('Vlan') && f.admin && sim.linkUp(d, f));
  if (!tr.length) return '';
  const L = ['Port        Mode         Encapsulation  Status        Native vlan'];
  for (const f of tr) L.push(`${pad(shortIf(f.name), 12)}${pad('on', 13)}${pad('802.1q', 15)}${pad('trunking', 14)}${f.native}`);
  L.push('', 'Port        Vlans allowed on trunk');
  for (const f of tr) L.push(`${pad(shortIf(f.name), 12)}${f.allowed === 'all' ? '1-4094' : compressVlans(f.allowed) || 'none'}`);
  L.push('', 'Port        Vlans allowed and active in management domain');
  for (const f of tr) L.push(`${pad(shortIf(f.name), 12)}${compressVlans([...d.vlans.keys()].filter((v) => f.allowed === 'all' || f.allowed.includes(v))) || 'none'}`);
  return L.join('\n');
}
function routeCode(r: Route): string {
  const star = r.net === 0 && r.mask === 0 ? '*' : ' ';
  if (r.code === 'O E2') return star === '*' ? 'O*E2' : 'O E2';
  return (r.code + star).padEnd(4);
}
function routeLine(sim: NetSim, d: Dev, r: Route): string {
  const p = `${n2ip(r.net)}/${maskLen(r.mask)}`;
  if (r.code === 'C') return `${routeCode(r)} ${p} is directly connected, ${r.iface}`;
  if (r.iface && r.via === undefined) return `${routeCode(r)} ${p} is directly connected, ${r.iface}`;
  const out = sim.lookup(d, r.via!)?.iface;
  if (r.code === 'S') return `${routeCode(r)} ${p} [${r.ad}/${r.metric}] via ${n2ip(r.via!)}`;
  return `${routeCode(r)} ${p} [${r.ad}/${r.metric}] via ${n2ip(r.via!)}, 00:00:${String(10 + (r.metric % 40)).padStart(2, '0')}, ${out ?? ''}`;
}
function showRoute(sim: NetSim, d: Dev, filter?: string): string {
  const rt = sim.routeTable(d);
  const f = (filter ?? '').toLowerCase();
  const target = ip2n(f);
  if (target !== null) {
    const hit = sim.lookup(d, target, rt);
    return hit ? `Routing entry for ${n2ip(hit.route.net)}/${maskLen(hit.route.mask)}\n  ${routeLine(sim, d, hit.route)}` : '% Network not in table';
  }
  const pick = (r: Route) => !f || (f.startsWith('o') && r.code.startsWith('O')) || (f.startsWith('s') && r.code === 'S') || (f.startsWith('c') && r.code === 'C');
  const def = rt.find((r) => r.net === 0 && r.mask === 0);
  const gw = def ? (def.via !== undefined ? n2ip(def.via) : def.iface) : undefined;
  const L = ['Codes: C - connected, S - static, O - OSPF, E2 - OSPF external type 2, * - candidate default', '', gw ? `Gateway of last resort is ${gw} to network 0.0.0.0` : 'Gateway of last resort is not set', ''];
  const lines = rt.filter(pick).map((r) => routeLine(sim, d, r));
  return [...L, ...lines].join('\n');
}
function ospfNeighbors(sim: NetSim, d: Dev): string {
  if (!d.ospf) return '';
  const me = sim.routerId(d);
  const ns = sim.ospfNeighbors(d);
  if (!ns.length) return '';
  const L = ['Neighbor ID     Pri   State           Dead Time   Address         Interface'];
  for (const n of ns) L.push(`${pad(n.rid, 16)}  1   ${pad(ip2n(n.rid)! > me ? 'FULL/DR' : 'FULL/BDR', 16)}00:00:3${n.ip.length % 10}    ${pad(n.ip, 16)}${n.iface}`);
  return L.join('\n');
}
function ipProtocols(sim: NetSim, d: Dev): string {
  if (!d.ospf) return '';
  const o = d.ospf;
  const L = [`Routing Protocol is "ospf ${o.pid}"`, `  Router ID ${n2ip(sim.routerId(d))}`, '  Routing for Networks:'];
  for (const n of o.nets) L.push(`    ${n2ip(n.net)} ${n2ip(n.wild)} area ${n.area}`);
  if (o.passive.size || o.passiveDefault) { L.push('  Passive Interface(s):'); for (const p of o.passive) if (!p.startsWith('no:')) L.push(`    ${p}`); }
  return L.join('\n');
}
function showAcl(d: Dev, name?: string): string {
  const L: string[] = [];
  for (const a of [...d.acls.values()].sort((x, y) => x.name.localeCompare(y.name))) {
    if (name && a.name !== name) continue;
    L.push(`${a.type === 'standard' ? 'Standard' : 'Extended'} IP access list ${a.name}`);
    for (const r of a.rules) L.push(`    ${r.seq} ${r.text}${r.hits ? ` (${r.hits} match${r.hits > 1 ? 'es' : ''})` : ''}`);
  }
  return L.join('\n');
}
function natTranslations(d: Dev): string {
  if (!d.natTable.length) return '';
  const seen = new Set<string>();
  const L = ['Pro  Inside global         Inside local          Outside local         Outside global'];
  for (const e of d.natTable) {
    const k = `${e.proto}${e.inGlobal}${e.inLocal}${e.outGlobal}`;
    if (seen.has(k)) continue;
    seen.add(k);
    L.push(`${pad(e.proto, 5)}${pad(e.inGlobal, 24)}${pad(e.inLocal, 22)}${pad(e.outGlobal, 22)}${e.outGlobal}`);
  }
  return L.join('\n');
}
const macOf = (id: string): string => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const x = h.toString(16).padStart(8, '0'); return `0100.${x.slice(0, 4)}.${x.slice(4, 8)}.c1`; };
function dhcpBindings(d: Dev): string {
  if (!d.bindings.length) return '';
  const L = ['Bindings from all pools not associated with VRF:', 'IP address      Client-ID/Hardware address    Lease expiration        Type'];
  for (const b of d.bindings) L.push(`${pad(n2ip(b.ip), 16)}${pad(macOf(b.host), 30)}${pad('Dec 05 2026 08:10 AM', 24)}Automatic`);
  return L.join('\n');
}
function portSecurity(c: Ctx, which?: string): string {
  const L: string[] = [];
  const list = which && canonIf(which) ? [c.d.ifaces.get(canonIf(which)!)!].filter(Boolean) : sortedIfaces(c.d).filter((f) => f.portSec);
  for (const f of list) {
    if (!f.portSec) { L.push(`Port Security              : Disabled`); continue; }
    L.push(`Port Security              : Enabled`, `Port Status                : ${c.sim.linkUp(c.d, f) ? 'Secure-up' : 'Secure-down'}`, `Violation Mode             : ${f.portSec.violation[0].toUpperCase()}${f.portSec.violation.slice(1)}`, `Maximum MAC Addresses      : ${f.portSec.max}`, `Sticky MAC Addresses       : ${f.portSec.sticky ? 1 : 0}`);
  }
  return L.join('\n');
}

// ---------------------------------------------------------------- configuration courante
export function runningConfig(sim: NetSim, d: Dev): string {
  const L: string[] = ['Building configuration...', '', 'Current configuration : 1024 bytes', '!', 'version 15.1', '!', `hostname ${d.hostname}`, '!'];
  for (const m of d.misc) L.push(m);
  if (d.misc.length) L.push('!');
  if (d.kind === 'switch' && d.ipRouting) L.push('ip routing', '!');
  if (d.dhcpOff) L.push('no service dhcp', '!');
  for (const e of d.dhcpExcluded) L.push(`ip dhcp excluded-address ${n2ip(e.lo)}${e.hi !== e.lo ? ` ${n2ip(e.hi)}` : ''}`);
  for (const p of d.dhcpPools.values()) {
    L.push(`ip dhcp pool ${p.name}`);
    if (p.net !== undefined) L.push(` network ${n2ip(p.net)} ${n2ip(p.mask!)}`);
    if (p.gw !== undefined) L.push(` default-router ${n2ip(p.gw)}`);
    if (p.dns !== undefined) L.push(` dns-server ${n2ip(p.dns)}`);
    if (p.lease) L.push(` lease ${p.lease}`);
  }
  if (d.dhcpExcluded.length || d.dhcpPools.size) L.push('!');
  if (d.ipv6Routing) L.push('ipv6 unicast-routing', '!');
  if (d.kind === 'switch') for (const [id, name] of [...d.vlans].sort((a, b) => a[0] - b[0])) if (id !== 1) L.push(`vlan ${id}`, ` name ${name}`, '!');
  for (const f of sortedIfaces(d)) {
    L.push(`interface ${f.name}`);
    if (f.desc) L.push(` description ${f.desc}`);
    if (f.encap) L.push(` encapsulation dot1Q ${f.encap.vlan}${f.encap.native ? ' native' : ''}`);
    if (d.kind === 'switch' && !f.name.startsWith('Vlan')) {
      if (f.vlan !== 1) L.push(` switchport access vlan ${f.vlan}`);
      if (f.native !== 1) L.push(` switchport trunk native vlan ${f.native}`);
      if (f.mode === 'trunk' && f.allowed !== 'all') L.push(` switchport trunk allowed vlan ${compressVlans(f.allowed) || 'none'}`);
      if (f.mode === 'trunk') L.push(' switchport mode trunk'); else if (f.vlan !== 1 || f.portSec) L.push(' switchport mode access');
      if (f.portSec) { L.push(' switchport port-security'); if (f.portSec.max !== 1) L.push(` switchport port-security maximum ${f.portSec.max}`); if (f.portSec.violation !== 'shutdown') L.push(` switchport port-security violation ${f.portSec.violation}`); if (f.portSec.sticky) L.push(' switchport port-security mac-address sticky'); }
    }
    if (f.ip) L.push(` ip address ${n2ip(f.ip.addr)} ${n2ip(f.ip.mask)}`);
    else if (d.kind === 'router' || f.name.startsWith('Vlan')) L.push(' no ip address');
    if (f.aclIn) L.push(` ip access-group ${f.aclIn} in`);
    if (f.aclOut) L.push(` ip access-group ${f.aclOut} out`);
    if (f.nat) L.push(` ip nat ${f.nat}`);
    if (f.ospfArea !== undefined && d.ospf) L.push(` ip ospf ${d.ospf.pid} area ${f.ospfArea}`);
    for (const a of f.ipv6) L.push(` ipv6 address ${a}`);
    for (const x of f.extra) L.push(` ${x}`);
    if (!f.admin) L.push(' shutdown');
    L.push('!');
  }
  if (d.ospf) {
    const o = d.ospf;
    L.push(`router ospf ${o.pid}`);
    if (o.rid !== undefined) L.push(` router-id ${n2ip(o.rid)}`);
    if (o.passiveDefault) L.push(' passive-interface default');
    for (const p of o.passive) L.push(p.startsWith('no:') ? ` no passive-interface ${p.slice(3)}` : ` passive-interface ${p}`);
    for (const n of o.nets) L.push(` network ${n2ip(n.net)} ${n2ip(n.wild)} area ${n.area}`);
    if (o.redistC) L.push(' redistribute connected subnets');
    if (o.redistS) L.push(' redistribute static subnets');
    if (o.defOrig) L.push(` default-information originate${o.defAlways ? ' always' : ''}`);
    L.push('!');
  }
  for (const r of d.routes) L.push(`ip route ${n2ip(r.net)} ${n2ip(r.mask)} ${r.null0 ? 'Null0' : r.iface ?? n2ip(r.via!)}${r.ad !== 1 ? ` ${r.ad}` : ''}`);
  if (d.gateway !== undefined) L.push(`ip default-gateway ${n2ip(d.gateway)}`);
  for (const r of d.natRules) L.push(`ip nat inside source list ${r.acl} interface ${r.iface} overload`);
  for (const r of d.v6routes) L.push(`ipv6 route ${r}`);
  if (d.routes.length || d.natRules.length || d.v6routes.length) L.push('!');
  for (const a of d.acls.values()) {
    if (/^\d+$/.test(a.name)) for (const r of a.rules) L.push(`access-list ${a.name} ${r.text}`);
    else { L.push(`ip access-list ${a.type} ${a.name}`); for (const r of a.rules) L.push(` ${r.seq} ${r.text}`); }
  }
  if (d.acls.size) L.push('!');
  L.push('line con 0', ...d.lineExtra.map((x) => ` ${x}`), ' !');
  L.push('line vty 0 4');
  if (d.vty.aclIn) L.push(` access-class ${d.vty.aclIn} in`);
  if (d.vty.password) L.push(' password 7 0822455D0A16');
  if (d.vty.login) L.push(d.vty.login === 'local' ? ' login local' : ' login');
  if (d.vty.transport.length) L.push(` transport input ${d.vty.transport.join(' ')}`);
  L.push('!', 'end');
  void sim;
  return L.join('\n');
}

// ---------------------------------------------------------------- ping / traceroute (IOS)
function resolveTarget(sim: NetSim, d: Dev, s: string): number | null {
  const n = ip2n(s);
  if (n !== null) return n;
  const r = sim.resolve(d, s);
  return 'ip' in r ? r.ip : null;
}
function iosPing(c: Ctx): string {
  const dst = ip2n(c.a[0]);
  if (dst === null) return '% Unrecognized host or address, or protocol not running.';
  let source: number | undefined;
  if (c.a[1].toLowerCase() === 'source') {
    const s = c.a[2];
    const f = canonIf(s) ? c.d.ifaces.get(canonIf(s)!) : undefined;
    source = f?.ip?.addr ?? ip2n(s) ?? undefined;
    if (source === undefined) return '% Invalid source';
  } else if (c.a[1]) return INVALID;
  const results: string[] = [];
  let ok = 0;
  const r = c.sim.probe(c.d.id, dst, 'icmp', undefined, { source });
  for (let i = 0; i < 5; i++) {
    const ch = r.ok ? '!' : r.kind === 'unreach' || r.kind === 'denied' ? 'U' : '.';
    results.push(ch);
    if (r.ok) ok++;
  }
  return ['Type escape sequence to abort.', `Sending 5, 100-byte ICMP Echos to ${n2ip(dst)}, timeout is 2 seconds:`, results.join(''), `Success rate is ${ok ? 100 : 0} percent (${ok}/5)${ok ? ', round-trip min/avg/max = 1/2/4 ms' : ''}`].join('\n');
}
function iosTrace(c: Ctx): string {
  const dst = ip2n(c.a[0]);
  if (dst === null) return '% Unrecognized host or address, or protocol not running.';
  const t = c.sim.trace(c.d.id, dst);
  const L = ['Type escape sequence to abort.', `Tracing the route to ${n2ip(dst)}`, ''];
  t.hops.forEach((h, i) => L.push(h === null ? `  ${i + 1}  *  *  *` : `  ${i + 1} ${n2ip(h)} 4 msec 0 msec 0 msec`));
  return L.join('\n');
}

// ---------------------------------------------------------------- IOS : exécution et aide
export function promptOf(sim: NetSim, id: string): string {
  const d = sim.dev(id);
  if (d.kind === 'pc') return 'C:\\>';
  if (d.kind === 'kali') return 'kali@audit:~$';
  if (d.kind === 'server' || d.kind === 'internet') return `${id}>`;
  if (d.user) return `${d.hostname}>`;
  const suffix: Record<Mode, string> = { priv: '', config: '(config)', if: isSub(d.ctx.ifaces?.[0] ?? '') ? '(config-subif)' : '(config-if)', vlan: '(config-vlan)', router: '(config-router)', line: '(config-line)', nacl: d.acls.get(d.ctx.acl ?? '')?.type === 'standard' ? '(config-std-nacl)' : '(config-ext-nacl)', dhcp: '(dhcp-config)' };
  return `${d.hostname}${suffix[d.mode]}#`;
}

export function runCli(sim: NetSim, id: string, line: string): CliResult {
  const d = sim.dev(id);
  if (d.kind === 'pc') return pcCommand(sim, d, line);
  if (d.kind === 'kali') return kaliCommand(sim, d, line);
  if (d.kind === 'server' || d.kind === 'internet') return { output: "Cet équipement n'a pas de console de configuration.", error: true };
  return execIos(sim, d, line);
}

/** Aide contextuelle (touche « ? ») : mots possibles à la position du curseur. */
export function completeCli(sim: NetSim, id: string, line: string): string[] {
  const d = sim.dev(id);
  if (d.kind !== 'router' && d.kind !== 'switch') {
    const cmds = d.kind === 'pc' ? ['ipconfig', 'ping', 'tracert', 'curl', 'telnet', 'nslookup'] : ['ip', 'ping', 'traceroute', 'curl', 'nc', 'nmap', 'nslookup'];
    const w = line.trim().toLowerCase();
    return cmds.filter((c) => c.startsWith(w));
  }
  const endsSpace = /\s$/.test(line);
  const t = toks(line);
  const prefix = endsSpace ? t : t.slice(0, -1);
  const partial = endsSpace ? '' : (t.at(-1) ?? '').toLowerCase();
  const mode: Mode = d.user ? 'priv' : d.mode;
  const out = new Set<string>();
  for (const e of ENTRIES) {
    if (!e.modes.includes(mode) || (e.kinds && !e.kinds.includes(d.kind))) continue;
    const pat = e.pat.split(' ');
    let ok = true;
    for (let i = 0; i < prefix.length; i++) {
      const p = pat[i];
      if (p === undefined) { ok = false; break; }
      if (p === '<...>') break;
      if (p.startsWith('<') || p.startsWith('[<')) continue;
      if (!p.startsWith(prefix[i].toLowerCase())) { ok = false; break; }
    }
    const next = pat[prefix.length];
    if (!ok || next === undefined) continue;
    if (next.startsWith('<') || next.startsWith('[<')) { if (!partial) out.add(next.replace(/[[\]]/g, '')); continue; }
    if (next.startsWith(partial)) out.add(next);
  }
  return [...out].sort();
}

// ---------------------------------------------------------------- PC (Windows) et poste d'audit (Linux)
function hostIp(d: Dev): string { return d.host.ip ? n2ip(d.host.ip.addr) : d.host.dhcp ? '0.0.0.0' : ''; }
function ipconfig(d: Dev, all: boolean): string {
  const ip = d.host.ip;
  const L = ['FastEthernet0 Connection:(default port)', ''];
  if (!ip) return [...L, '   Link-local IPv6 Address.........: FE80::2D0:BAFF:FE12:3456', '   IPv4 Address...................: 169.254.34.86', '   Subnet Mask....................: 255.255.0.0', '   Default Gateway................: 0.0.0.0'].join('\n');
  L.push(`   IPv4 Address...................: ${n2ip(ip.addr)}`, `   Subnet Mask....................: ${n2ip(ip.mask)}`, `   Default Gateway................: ${d.host.gw !== undefined ? n2ip(d.host.gw) : '0.0.0.0'}`);
  if (all) L.push(`   DNS Servers....................: ${d.host.dns !== undefined ? n2ip(d.host.dns) : ''}`, `   DHCP Enabled...................: ${d.host.dhcp ? 'Yes' : 'No'}`);
  return L.join('\n');
}
function pcCommand(sim: NetSim, d: Dev, line: string): CliResult {
  const t = toks(line);
  const w = (t[0] ?? '').toLowerCase();
  const ok = (output: string): CliResult => ({ output, error: false });
  const ko = (output: string): CliResult => ({ output, error: true });
  if (!w) return ok('');
  if (w === 'ipconfig') {
    const flag = (t[1] ?? '').toLowerCase();
    if (flag === '/renew') {
      if (!d.host.dhcp) return ko('Cette interface est configurée avec une adresse statique.');
      return sim.dhcpRenew(d) ? ok(`${hostIp(d) ? 'DHCP request successful.\n' : ''}${ipconfig(d, false)}`) : ko('DHCP request failed.\nAucun serveur DHCP n’a répondu : une adresse APIPA est utilisée.');
    }
    return ok(ipconfig(d, flag === '/all'));
  }
  if (w === 'ping') {
    if (!t[1]) return ko('Usage : ping <adresse ou nom>');
    const dst = resolveTarget(sim, d, t[1]);
    if (dst === null) return ko(`Ping request could not find host ${t[1]}. Please check the name and try again.`);
    const r = sim.probe(d.id, dst);
    const L = [`Pinging ${n2ip(dst)} with 32 bytes of data:`, ''];
    let got = 0;
    const ttl = r.ok ? replyTtl(sim, d, dst, r.dev) : 0;
    for (let i = 0; i < 4; i++) {
      if (r.ok) { got++; L.push(`Reply from ${n2ip(dst)}: bytes=32 time<1ms TTL=${ttl}`); }
      else if (r.kind === 'unreach' || r.kind === 'denied') L.push(`Reply from ${r.hopIp !== undefined ? n2ip(r.hopIp) : hostIp(d)}: Destination host unreachable.`);
      else L.push('Request timed out.');
    }
    L.push('', `Ping statistics for ${n2ip(dst)}:`, `    Packets: Sent = 4, Received = ${got}, Lost = ${4 - got} (${(4 - got) * 25}% loss),`);
    return ok(L.join('\n'));
  }
  if (w === 'tracert') {
    const dst = t[1] ? resolveTarget(sim, d, t[1]) : null;
    if (dst === null) return ko('Usage : tracert <adresse ou nom>');
    const tr = sim.trace(d.id, dst);
    const L = [`Tracing route to ${n2ip(dst)} over a maximum of 30 hops:`, ''];
    tr.hops.forEach((h, i) => L.push(h === null ? `  ${pad(String(i + 1), 3)} *        *        *        Request timed out.` : `  ${pad(String(i + 1), 3)} 1 ms     0 ms     0 ms     ${n2ip(h)}`));
    L.push('', 'Trace complete.');
    return ok(L.join('\n'));
  }
  if (w === 'nslookup') return nslookup(sim, d, t[1]);
  if (w === 'curl' || w === 'telnet') return tcpTool(sim, d, w, t.slice(1));
  if (w === 'help') return ok('Commandes : ipconfig [/all|/renew], ping, tracert, nslookup, curl, telnet');
  return ko(`'${t[0]}' n'est pas reconnu en tant que commande interne ou externe.`);
}
/** TTL vu dans la réponse : valeur initiale de l'équipement répondant moins un par routeur traversé. */
function replyTtl(sim: NetSim, d: Dev, dst: number, answered?: string): number {
  const kind = answered ? sim.dev(answered).kind : 'pc';
  const base = kind === 'router' || kind === 'switch' ? 255 : kind === 'pc' ? 128 : 64;
  return base - Math.max(0, sim.trace(d.id, dst).hops.length - 1);
}
function nslookup(sim: NetSim, d: Dev, name?: string): CliResult {
  if (!name) return { output: 'Usage : nslookup <nom>', error: true };
  const r = sim.resolve(d, name);
  if ('error' in r) return { output: `*** ${r.error}`, error: true };
  return { output: [`Server:  ${n2ip(d.host.dns!)}`, `Address: ${n2ip(d.host.dns!)}#53`, '', 'Non-authoritative answer:', `Name:    ${name}`, `Address: ${n2ip(r.ip)}`].join('\n'), error: false };
}
function tcpTool(sim: NetSim, d: Dev, tool: string, args: string[]): CliResult {
  let host = args[0] ?? '';
  let port = tool === 'telnet' ? Number(args[1] ?? 23) : 80;
  if (tool === 'curl') {
    const m = host.match(/^(https?):\/\/([^/:]+)(?::(\d+))?/i);
    if (m) { port = m[3] ? Number(m[3]) : m[1].toLowerCase() === 'https' ? 443 : 80; host = m[2]; }
    else { const m2 = host.match(/^([^/:]+):(\d+)/); if (m2) { host = m2[1]; port = Number(m2[2]); } else host = host.split('/')[0]; }
  }
  if (!host) return { output: `Usage : ${tool} <hôte>`, error: true };
  const dst = resolveTarget(sim, d, host);
  if (dst === null) return { output: tool === 'curl' ? `curl: (6) Could not resolve host: ${host}` : `Impossible de résoudre ${host}`, error: true };
  const r = sim.probe(d.id, dst, 'tcp', port);
  if (r.ok) return { output: tool === 'curl' ? `HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html\n\n<html><body>Bienvenue</body></html>` : `Trying ${n2ip(dst)}...Open\n\nUser Access Verification\n\nUsername:`, error: false };
  if (r.kind === 'refused') return { output: tool === 'curl' ? `curl: (7) Failed to connect to ${n2ip(dst)} port ${port}: Connection refused` : `Trying ${n2ip(dst)}...\n% Connection refused by remote host`, error: true };
  return { output: tool === 'curl' ? `curl: (28) Connection timed out after 5001 milliseconds` : `Trying ${n2ip(dst)}...\n% Connection timed out; remote host not responding`, error: true };
}

const NMAP_PORTS = [21, 22, 23, 25, 53, 80, 110, 135, 139, 443, 445, 3306, 3389, 8080];
const VERSIONS: Record<number, string> = { 22: 'OpenSSH 8.2p1 Ubuntu', 23: 'Linux telnetd', 80: 'nginx 1.18.0', 443: 'nginx 1.18.0', 445: 'Samba smbd 4.x', 3306: 'MySQL 5.7.40', 21: 'vsftpd 3.0.3', 53: 'ISC BIND 9.16' };
function portSpec(s: string): number[] {
  const out: number[] = [];
  for (const part of s.split(',')) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return fail('Invalid port specification');
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    for (let p = a; p <= b && p <= 65535; p++) out.push(p);
  }
  return out.slice(0, 2000);
}
function nmap(sim: NetSim, d: Dev, args: string[]): CliResult {
  const A = args.slice();
  let sn = false, sv = false, ports: number[] | null = null, target = '';
  while (A.length) {
    const a = A.shift()!;
    if (a === '-sn' || a === '-sP') sn = true;
    else if (a === '-sV') sv = true;
    else if (a === '-p') ports = portSpec(A.shift() ?? '');
    else if (a.startsWith('-p') && a.length > 2) ports = portSpec(a.slice(2));
    else if (a === '-F') ports = NMAP_PORTS;
    else if (a.startsWith('-')) continue;
    else target = a;
  }
  if (!target) return { output: 'Usage : nmap [-sn] [-sV] [-p ports] <cible ou réseau/CIDR>', error: true };
  const cidr = parseCidr(target);
  const ips: number[] = [];
  if (cidr) {
    if (cidr.len < 22) return { output: 'Plage trop large pour ce laboratoire (utilise un /22 ou plus petit).', error: true };
    const size = 2 ** (32 - cidr.len);
    for (let i = 0; i < size; i++) ips.push(cidr.net + i);
  } else {
    const n = resolveTarget(sim, d, target);
    if (n === null) return { output: `Failed to resolve "${target}".`, error: true };
    ips.push(n);
  }
  const L = ['Starting Nmap 7.94 ( https://nmap.org ) at 2026-11-28 10:00 UTC'];
  let up = 0;
  for (const ip of ips) {
    if (cidr && cidr.len < 31 && (ip === cidr.net || ip === (cidr.net | (~cidr.mask >>> 0)) >>> 0)) continue;
    const ping = sim.probe(d.id, ip, 'icmp');
    const alive = ping.ok || [80, 443].some((p) => { const r = sim.probe(d.id, ip, 'tcp', p); return r.ok || r.kind === 'refused'; });
    if (!alive) continue;
    up++;
    L.push(`Nmap scan report for ${n2ip(ip)}`, 'Host is up (0.00045s latency).');
    if (sn) continue;
    let closed = 0;
    const rows: string[] = [];
    for (const p of ports ?? NMAP_PORTS) {
      const r: Probe = sim.probe(d.id, ip, 'tcp', p);
      if (r.ok) rows.push(`${pad(`${p}/tcp`, 9)}${pad('open', 9)}${pad(SERVICE_NAMES[p] ?? 'unknown', 14)}${sv ? (VERSIONS[p] ?? '') : ''}`.trimEnd());
      else if (r.kind === 'refused') closed++;
      else rows.push(`${pad(`${p}/tcp`, 9)}${pad('filtered', 9)}${SERVICE_NAMES[p] ?? 'unknown'}`);
    }
    if (closed) L.push(`Not shown: ${closed} closed tcp ports (conn-refused)`);
    L.push('PORT      STATE    SERVICE' + (sv ? '       VERSION' : ''), ...rows, '');
  }
  L.push(`Nmap done: ${ips.length} IP address${ips.length > 1 ? 'es' : ''} (${up} host${up > 1 ? 's' : ''} up) scanned in ${(0.3 + ips.length * 0.01).toFixed(2)} seconds`);
  return { output: L.join('\n'), error: false };
}
function kaliCommand(sim: NetSim, d: Dev, line: string): CliResult {
  const t = toks(line);
  const w = (t[0] ?? '').toLowerCase();
  const ok = (output: string): CliResult => ({ output, error: false });
  const ko = (output: string): CliResult => ({ output, error: true });
  if (!w) return ok('');
  if (w === 'ip') {
    const sub = (t[1] ?? '').toLowerCase();
    if (sub.startsWith('a')) return ok(`2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet ${d.host.ip ? `${n2ip(d.host.ip.addr)}/${maskLen(d.host.ip.mask)}` : '(aucune adresse)'} brd + scope global eth0`);
    if (sub.startsWith('r')) return ok(d.host.gw !== undefined && d.host.ip ? `default via ${n2ip(d.host.gw)} dev eth0\n${n2ip(net(d.host.ip.addr, d.host.ip.mask))}/${maskLen(d.host.ip.mask)} dev eth0 proto kernel scope link src ${n2ip(d.host.ip.addr)}` : '');
    return ko('Usage : ip addr | ip route');
  }
  if (w === 'ping') {
    const target = t.find((x, i) => i > 0 && !x.startsWith('-') && !/^\d+$/.test(x) || (i > 0 && ip2n(x) !== null));
    if (!target) return ko('Usage : ping [-c n] <hôte>');
    const dst = resolveTarget(sim, d, target);
    if (dst === null) return ko(`ping: ${target}: Name or service not known`);
    const r = sim.probe(d.id, dst);
    const L = [`PING ${n2ip(dst)} (${n2ip(dst)}) 56(84) bytes of data.`];
    const ttl = r.ok ? replyTtl(sim, d, dst, r.dev) : 0;
    for (let i = 1; i <= 4; i++) if (r.ok) L.push(`64 bytes from ${n2ip(dst)}: icmp_seq=${i} ttl=${ttl} time=0.${40 + i} ms`); else if (r.kind === 'unreach' || r.kind === 'denied') L.push(`From ${r.hopIp !== undefined ? n2ip(r.hopIp) : '?'} icmp_seq=${i} Destination Host Unreachable`);
    L.push('', `--- ${n2ip(dst)} ping statistics ---`, `4 packets transmitted, ${r.ok ? 4 : 0} received, ${r.ok ? 0 : 100}% packet loss`);
    return ok(L.join('\n'));
  }
  if (w === 'traceroute') {
    const dst = t[1] ? resolveTarget(sim, d, t[1]) : null;
    if (dst === null) return ko('Usage : traceroute <hôte>');
    const tr = sim.trace(d.id, dst);
    const L = [`traceroute to ${n2ip(dst)}, 30 hops max, 60 byte packets`];
    tr.hops.forEach((h, i) => L.push(h === null ? ` ${i + 1}  * * *` : ` ${i + 1}  ${n2ip(h)}  0.4 ms  0.3 ms  0.3 ms`));
    return ok(L.join('\n'));
  }
  if (w === 'nmap') return nmap(sim, d, t.slice(1));
  if (w === 'nslookup') return nslookup(sim, d, t[1]);
  if (w === 'curl') return tcpTool(sim, d, 'curl', t.slice(1));
  if (w === 'nc') {
    const args = t.slice(1).filter((x) => !x.startsWith('-'));
    const dst = args[0] ? resolveTarget(sim, d, args[0]) : null;
    const port = Number(args[1]);
    if (dst === null || !port) return ko('Usage : nc -zv <hôte> <port>');
    const r = sim.probe(d.id, dst, 'tcp', port);
    return r.ok ? ok(`Connection to ${args[0]} ${port} port [tcp/${SERVICE_NAMES[port] ?? '*'}] succeeded!`) : ko(`nc: connect to ${args[0]} port ${port} (tcp) failed: ${r.kind === 'refused' ? 'Connection refused' : 'Connection timed out'}`);
  }
  if (w === 'help') return ok('Commandes : ip addr, ip route, ping, traceroute, nmap, nslookup, curl, nc -zv <hôte> <port>');
  return ko(`bash: ${t[0]}: command not found`);
}

export { inNet };
