/** Utilitaires d'adresses IPv4 et de noms d'interfaces (communs au simulateur et à son interpréteur de commandes). */

// ---------------------------------------------------------------- utilitaires d'adresses
export function ip2n(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((x) => x > 255)) return null;
  return (((p[0] * 256 + p[1]) * 256 + p[2]) * 256 + p[3]) >>> 0;
}
export const n2ip = (n: number): string => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
export const maskFromLen = (l: number): number => (l <= 0 ? 0 : (0xffffffff << (32 - l)) >>> 0);
export function maskLen(m: number): number {
  let l = 0;
  for (let i = 31; i >= 0 && (m >>> i) & 1; i--) l++;
  return l;
}
export const validMask = (m: number): boolean => maskFromLen(maskLen(m)) === m;
export const net = (ip: number, mask: number): number => (ip & mask) >>> 0;
export const inNet = (ip: number, n: number, mask: number): boolean => net(ip, mask) === net(n, mask);
export const isPrivate = (ip: number): boolean => inNet(ip, ip2n('10.0.0.0')!, maskFromLen(8)) || inNet(ip, ip2n('172.16.0.0')!, maskFromLen(12)) || inNet(ip, ip2n('192.168.0.0')!, maskFromLen(16));
export function parseCidr(s: string): { net: number; len: number; mask: number } | null {
  const m = s.trim().match(/^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})$/);
  const n = m ? ip2n(m[1]) : null;
  if (!m || n === null || +m[2] > 32) return null;
  const mask = maskFromLen(+m[2]);
  return { net: net(n, mask), len: +m[2], mask };
}

// ---------------------------------------------------------------- noms d'interfaces
export function canonIf(raw: string): string | null {
  const s = raw.replace(/\s+/g, '');
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(?:gigabitethernet|gigabit|gig|gi|g)(\d[\d/.]*)$/i))) return `GigabitEthernet${m[1]}`;
  if ((m = s.match(/^(?:fastethernet|fast|fa|f)(\d[\d/.]*)$/i))) return `FastEthernet${m[1]}`;
  if ((m = s.match(/^(?:serial|ser|s)(\d[\d/.]*)$/i))) return `Serial${m[1]}`;
  if ((m = s.match(/^(?:loopback|lo)(\d+)$/i))) return `Loopback${m[1]}`;
  if ((m = s.match(/^vlan(\d+)$/i))) return `Vlan${m[1]}`;
  if ((m = s.match(/^eth(\d+)$/i))) return `eth${m[1]}`;
  return null;
}
export const shortIf = (n: string): string => n.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Serial', 'Se').replace('Loopback', 'Lo').replace('Vlan', 'Vl');
export const natKey = (s: string) => s.split(/(\d+)/).map((p, i) => (i % 2 ? p.padStart(6, '0') : p)).join('');
export const parentOf = (n: string): string => n.replace(/\.\d+$/, '');
export const isSub = (n: string): boolean => /\.\d+$/.test(n);

