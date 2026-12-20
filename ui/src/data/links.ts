import { NEKOWEB_CONFIG } from "@/config";

export interface SiteButtonConfig {
  src: string;
  canonicalUrl: string;
  canonicalSrc: string;
  alt: string;
  width: number;
  height: number;
  snippet: string;
}

export interface IdentityLink {
  label: string;
  href: string;
  handle?: string;
  relMe?: boolean;
}

export interface WebringBase {
  id: string;
  name: string;
  description?: string;
  hostOnly?: string;
}

export interface StaticWebring extends WebringBase {
  kind: "static";
  indexUrl: string;
  prevUrl: string;
  nextUrl: string;
  randomUrl?: string;
  badgeSrc?: string;
  badgeWidth?: number;
  badgeHeight?: number;
  placement?: "both" | "footer" | "links";
}

export interface ScriptWebring extends WebringBase {
  kind: "script";
  indexUrl?: string;
  containerId: string;
  scripts: string[];
  stylesheet?: string;
  placement?: "footer" | "links";
}

export interface IframeWebring extends WebringBase {
  kind: "iframe";
  indexUrl?: string;
  iframeSrc: string;
  title?: string;
  width?: number;
  height?: number;
  placement?: "both" | "footer" | "links";
}

export type WebringEntry = StaticWebring | ScriptWebring | IframeWebring;

export interface NeighborButton {
  name: string;
  href: string;
  buttonSrc: string;
  note?: string;
}

export interface LinkItem {
  title: string;
  href: string;
  note?: string;
  altLinks?: { label: string; href: string }[];
  tag?: string;
}

export interface LinkGroup {
  id?: string;
  title: string;
  description?: string;
  columns?: 1 | 2 | 3;
  links: LinkItem[];
}

export interface LinkSubcategory {
  id?: string;
  title: string;
  description?: string;
  columns?: 1 | 2 | 3;
  links?: LinkItem[];
  groups?: LinkGroup[];
}

export interface LinkCategory {
  id?: string;
  title: string;
  description?: string;
  columns?: 1 | 2 | 3;
  links?: LinkItem[];
  subcategories?: LinkSubcategory[];
}

export const linksMeta = {
  updated: "2026-12-20",
  summary:
    "Webrings, neighbors, tools, security references, and corners of the small web worth bookmarking.",
  credit: "Much of this directory was originally curated by sizeof(cat).",
};

export const SITE_BUTTON: SiteButtonConfig = {
  src: "/webring/morax-88x31.gif",
  canonicalUrl: "https://morax.dev/",
  canonicalSrc: "https://morax.dev/webring/morax-88x31.gif",
  alt: "Morax",
  width: 88,
  height: 31,
  snippet:
    '<a href="https://morax.dev/"><img src="https://morax.dev/webring/morax-88x31.gif" alt="Morax" width="88" height="31"></a>',
};

export const SOCIAL_LINKS: IdentityLink[] = [
  {
    label: "Nekoweb",
    handle: NEKOWEB_CONFIG.hostname,
    href: `https://${NEKOWEB_CONFIG.hostname}/`,
  },
  {
    label: "GitHub",
    handle: "@DrMorax",
    href: "https://github.com/DrMorax",
    relMe: true,
  },
  {
    label: "Email",
    handle: "drmorax@proton.me",
    href: "mailto:drmorax@proton.me",
    relMe: true,
  },
];

export const WEBRINGS: WebringEntry[] = [
  {
    id: "genshin-ring",
    name: "Genshin Impact Webring",
    kind: "static",
    description: "Personal sites by fans of Genshin Impact.",
    indexUrl: "https://mashumaro.nekoweb.org/genshinring.html",
    prevUrl:
      "https://mashumaro.nekoweb.org/genshinring/members.html?action=previous",
    nextUrl:
      "https://mashumaro.nekoweb.org/genshinring/members.html?action=next",
    badgeSrc: "https://mashumaro.nekoweb.org/media/genshin/button2.png",
    badgeWidth: 88,
    badgeHeight: 31,
    placement: "both",
  },
];

export const NEIGHBOR_BUTTONS: NeighborButton[] = [];

export const LINK_CATEGORIES: LinkCategory[] = [
  {
    title: "Beginners",
    columns: 1,
    links: [
      {
        title: "ExplainingComputers.com by Christopher Barnatt",
        href: "https://www.explainingcomputers.com/",
      },
      {
        title: "Build your own website; host your own services",
        href: "https://landchad.net/",
      },
      {
        title: "Teach Yourself Programming in Ten Years",
        href: "https://norvig.com/21-days.html",
      },
    ],
  },
  {
    title: "Security",
    columns: 2,
    links: [
      {
        title: "Heads Threat model",
        href: "https://osresearch.net/Heads-threat-model/",
      },
      {
        title: "Good Software Can Go Bad",
        href: "https://www.kaspersky.com/about/press-releases/2014_good-software-can-go-bad",
      },
      {
        title: "How To Secure A Linux Server",
        href: "https://github.com/imthenachoman/How-To-Secure-A-Linux-Server",
      },
      {
        title: "SMS phishing is way too easy",
        href: "https://www.bejarano.io/sms-phishing/",
      },
      {
        title: "SS7 Attacks: Intercepting SMS and Calls As Easy As ABC",
        href: "https://secure-voice.com/ss7_attacks/",
      },
      {
        title: "The Six Dumbest Ideas in Computer Security",
        href: "https://www.ranum.com/security/computer_security/editorials/dumb/",
      },
      {
        title: "The Organizer’s Activity Book",
        href: "https://ourdataourselves.tacticaltech.org/posts/the-organisers-activity-book/",
      },
      {
        title: "Awesome Hacking",
        href: "https://github.com/Hack-with-Github/Awesome-Hacking",
      },
      {
        title: "macOS Security and Privacy Guide",
        href: "https://github.com/drduh/macOS-Security-and-Privacy-Guide",
      },
      {
        title: "Hardening OSX 10.11 El Capitan",
        href: "http://docs.hardentheworld.org/OS/OSX_10.11_El_Capitan",
      },
      {
        title: "Securing Debian",
        href: "https://www.debian.org/doc/manuals/securing-debian-manual/",
      },
      {
        title: "Awesome Security",
        href: "https://github.com/sbilly/awesome-security",
      },
      {
        title: "Surveillance Self-Defense",
        href: "https://ssd.eff.org/",
      },
      {
        title: "Linux Security Hardening and Other Tweaks",
        href: "https://vez.mrsk.me/linux-hardening.html",
      },
      {
        title: "Linux hardening checklist",
        href: "https://github.com/trimstray/linux-hardening-checklist",
      },
      { title: "GnuPG", href: "https://gnupg.org/" },
      {
        title: "Hardening macOS",
        href: "https://www.bejarano.io/hardening-macos/",
      },
      {
        title: "Simple SSH Security",
        href: "https://disknotifier.com/blog/simple-ssh-security/",
      },
      {
        title: "The Paranoid Security Guide",
        href: "http://crunchbang.org/forums/viewtopic.php?id=24722",
      },
      {
        title: "Datasec Handbook",
        href: "https://shiromarieke.github.io/odessa_handbook",
      },
      {
        title: "Security Education 101",
        href: "https://sec.eff.org/articles",
      },
      {
        title: "Security Is Not an Absolute",
        href: "https://systemoverlord.com/2018/02/05/security-is-not-an-absolute.html",
      },
      {
        title: "nets.ec - old Blackhat Library",
        href: "https://nets.ec/",
      },
      {
        title: "Anarcho-Tech NYC Wiki",
        href: "https://github.com/AnarchoTechNYC/meta/wiki",
      },
      {
        title: "How to Exit the Matrix",
        href: "https://stalluminati.neocities.org/matrix/",
      },
      { title: "Security in a Box", href: "https://securityinabox.org/" },
      { title: "Cybrary", href: "https://www.cybrary.it/" },
      {
        title: "blackhat archives",
        href: "https://www.blackhat.com/html/archives.html",
      },
      { title: "hide01.ir", href: "https://hide01.ir/" },
      { title: "Applied Crypto Hardening", href: "https://bettercrypto.org/" },
      {
        title: "Security & Privacy Evaluations",
        href: "https://madaidans-insecurities.github.io/",
      },
      {
        title: "Tor known exit nodes",
        href: "https://check.torproject.org/torbulkexitlist",
      },
      {
        title: "zuluCrypt",
        href: "https://github.com/mhogomchungu/zuluCrypt/",
      },
      {
        title: "Picocrypt",
        href: "https://github.com/Picocrypt/Picocrypt",
      },
      {
        title: "Have I been pwned",
        href: "https://haveibeenpwned.com/",
      },
      {
        title: "Brave Browser Hardening",
        href: "https://gitlab.com/CHEF-KOCH/brave-browser-hardening",
      },
      { title: "DeHashed", href: "https://dehashed.com/" },
      { title: "Certificate Search", href: "https://crt.sh/" },
      {
        title: "objection - Runtime Mobile Exploration",
        href: "https://github.com/sensepost/objection",
      },
      { title: "LeakCheck", href: "https://leakcheck.io/" },
      {
        title: "Windows 10 security guide",
        href: "https://heimdalsecurity.com/windows-10-security-guide",
      },
      { title: "EldritchData", href: "https://eldritchdata.neocities.org/" },
      {
        title:
          "Detecting unauthorized physical access with beans, lentils and colored rice",
        href: "https://dys2p.com/en/2021-12-tamper-evident-protection.html",
      },
      {
        title: "How to tamper protect a laptop",
        href: "https://mullvad.net/en/help/how-tamper-protect-laptop/",
      },
      {
        title: "Haven: Keep Watch",
        href: "https://guardianproject.github.io/haven/",
      },
      {
        title: "Cybersecurity handbook",
        href: "https://guidesmiths.github.io/cybersecurity-handbook/",
      },
      { title: "Bruteforcing wordlists", href: "https://weakpass.com/" },
    ],
    subcategories: [
      {
        title: "Awesome security",
        columns: 2,
        links: [
          {
            title: "Awesome Red Team Ops",
            href: "https://github.com/CyberSecurityUP/Awesome-Red-Team-Operations",
          },
          {
            title: "Awesome Red Teaming",
            href: "https://github.com/yeyintminthuhtut/Awesome-Red-Teaming",
          },
          {
            title: "Awesome Red Team ToolKit",
            href: "https://0x1.gitlab.io/pentesting/Red-Teaming-Toolkit/",
          },
          {
            title: "Awesome Blue Team Ops",
            href: "https://github.com/fabacab/awesome-cybersecurity-blueteam",
          },
          {
            title: "Awesome OSINT",
            href: "https://github.com/jivoi/awesome-osint",
          },
          {
            title: "Awesome DevSecOps",
            href: "https://github.com/devsecops/awesome-devsecop",
          },
          {
            title: "Awesome Pentesting",
            href: "https://github.com/enaqx/awesome-pentest",
          },
          {
            title: "Awesome Cloud Pentesting",
            href: "https://github.com/CyberSecurityUP/Awesome-Cloud-PenTest",
          },
          {
            title: "Awesome Shodan",
            href: "https://github.com/jakejarvis/awesome-shodan-queries",
          },
          {
            title: "Awesome AWS Security",
            href: "https://github.com/jassics/awesome-aws-security",
          },
          {
            title: "Awesome Malware Analysis & Reverse Engineering",
            href: "https://github.com/CyberSecurityUP/Awesome-Malware-Analysis-Reverse-Engineering",
          },
          {
            title: "Awesome Malware Analysis",
            href: "https://github.com/rshipp/awesome-malware-analysis",
          },
          {
            title: "Awesome Computer Forensics",
            href: "https://github.com/cugu/awesome-forensics",
          },
          {
            title: "Awesome Cloud Security",
            href: "https://github.com/4ndersonLin/awesome-cloud-security",
          },
          {
            title: "Awesome Reverse Engineering",
            href: "https://github.com/tylerha97/awesome-reversing",
          },
          {
            title: "Awesome Threat Intelligence",
            href: "https://github.com/hslatman/awesome-threat-intelligence",
          },
          {
            title: "Awesome SOC",
            href: "https://github.com/cyb3rxp/awesome-soc",
          },
          {
            title: "Awesome Social Engineering",
            href: "https://github.com/v2-dev/awesome-social-engineering",
          },
          {
            title: "Awesome Web Security",
            href: "https://github.com/qazbnm456/awesome-web-security#prototype-pollution",
          },
          {
            title: "Awesome API Security",
            href: "https://github.com/arainho/awesome-api-security",
          },
          {
            title: "Awesome Incident Response",
            href: "https://github.com/Correia-jpv/fucking-awesome-incident-response",
          },
          {
            title: "Awesome Burpsuite Extensions",
            href: "https://github.com/snoopysecurity/awesome-burp-extensions",
          },
          {
            title: "Awesome IOT",
            href: "https://github.com/phodal/awesome-iot/blob/master/README.md",
          },
          {
            title: "Awesome IOS Security",
            href: "https://github.com/Cy-clon3/awesome-ios-security",
          },
          {
            title: "Awesome Embedded & IOT Security",
            href: "https://github.com/fkie-cad/awesome-embedded-and-iot-security",
          },
          {
            title: "Awesome IOT Hacks",
            href: "https://github.com/nebgnahz/awesome-iot-hacks",
          },
          {
            title: "Awesome Piracy",
            href: "https://github.com/Igglybuff/awesome-piracy",
          },
          {
            title: "Awesome Memory Forensics",
            href: "https://github.com/digitalisx/awesome-memory-forensics",
          },
          {
            title: "Awesome OSCP",
            href: "https://github.com/0x4D31/awesome-oscp",
          },
        ],
      },
      {
        title: "Disk encryption",
        columns: 2,
        links: [
          {
            title: "ArchLinux dm-crypt",
            href: "https://wiki.archlinux.org/index.php/Dm-crypt",
          },
          {
            title: "Linux Unified Key Setup (LUKS)",
            href: "https://wiki.archlinux.org/title/Dm-crypt/Encrypting_an_entire_system",
          },
          { title: "VeraCrypt", href: "https://veracrypt.fr/" },
          {
            title: "macOS FileVault 2",
            href: "https://support.apple.com/en-us/HT204837",
          },
        ],
      },
      {
        title: "Pentesting",
        columns: 2,
        links: [
          {
            title: "Penetration Testing, Beginners To Expert!",
            href: "https://github.com/xalgord/Massive-Web-Application-Penetration-Testing-Bug-Bounty-Notes",
          },
          {
            title: "GOAD (Game Of Active Directory)",
            href: "https://github.com/Orange-Cyberdefense/GOAD",
          },
          {
            title:
              "Hundreds of Offensive and Useful Docker Images for Network Intrusion",
            href: "https://houdini.secsi.io/",
          },
          {
            title: "Mobile Application Penetration Testing Cheat Sheet",
            href: "https://github.com/tanprathan/MobileApp-Pentest-Cheatsheet",
          },
          {
            title: "Preparing for Penetration Testing",
            href: "https://systemoverlord.com/2018/02/14/preparing-for-penetration-testing-with-kali-linux.html",
          },
          {
            title:
              "Building a Home Lab for Offensive Security & Security Research",
            href: "https://systemoverlord.com/2017/10/24/building-a-home-lab-for-offensive-security-basics.html",
          },
          { title: "Burp Suite", href: "https://portswigger.net/burp" },
          {
            title: "Canary Tokens",
            href: "https://canarytokens.org/generate",
          },
          { title: "ZoomEye", href: "https://www.zoomeye.org/" },
          { title: "Spyse", href: "https://spyse.com/" },
          {
            title: "Entropy Toolkit",
            href: "https://github.com/evildevill/entropy",
          },
          { title: "FOFA", href: "https://fofa.so/" },
          { title: "Natlas", href: "https://natlas.io/" },
          { title: "Shodan", href: "https://www.shodan.io/" },
          { title: "Syslifters", href: "https://www.syslifters.com/" },
          {
            title: "Zeek Network Security Monitoring",
            href: "https://zeek.org/",
          },
          {
            title: "Suricata threat detection engine",
            href: "https://suricata.io/",
          },
          { title: "Wireshark", href: "https://www.wireshark.org/" },
          { title: "Intercepter-NG", href: "http://sniff.su/" },
          { title: "IP logger", href: "https://ps3cfw.com/iplog.php" },
          {
            title: "initrd.net - Repository of radio tools",
            href: "https://initrd.net/",
          },
        ],
      },
      {
        title: "OSINT",
        columns: 2,
        links: [
          {
            title: "Free IP search & identifications of IoC and IoA",
            href: "https://prowl.lupovis.io/",
          },
          { title: "OSINT Framework", href: "https://osintframework.com/" },
          {
            title: "Cyber Defense Search Engine",
            href: "https://www.onyphe.io/",
          },
          {
            title: "OSINT Essentials",
            href: "https://www.osintessentials.com/",
          },
          {
            title: "Awesome OSINT",
            href: "https://github.com/jivoi/awesome-osint",
          },
          { title: "Netlas", href: "https://netlas.io/" },
          { title: "Epieos", href: "https://epieos.com/" },
          { title: "List of OSINT links", href: "https://osint.link/" },
          { title: "Sherloq", href: "https://github.com/GuidoBartoli/sherloq" },
          { title: "socialscan", href: "https://github.com/iojw/socialscan" },
          { title: "GHunt", href: "https://github.com/mxrch/GHunt" },
          { title: "Fullhunt", href: "https://fullhunt.io/" },
          {
            title: "Identify public data leaks",
            href: "https://leakix.net/",
          },
          {
            title: "email2phonenumber",
            href: "https://github.com/martinvigo/email2phonenumber",
          },
          {
            title: "Phonerator",
            href: "https://www.martinvigo.com/tools/phonerator/",
          },
          {
            title: "Search for internet-connected devices",
            href: "https://pulsedive.com/",
          },
          {
            title: "Map wireless access points worldwide",
            href: "https://www.wigle.net/",
          },
          { title: "Multi-service image search", href: "https://iqdb.org/" },
          {
            title: "Sherlock",
            href: "https://github.com/sherlock-project/sherlock",
          },
          { title: "Tribler", href: "https://www.tribler.org/" },
          { title: "Grep Github repos", href: "https://grep.app/" },
          { title: "Syslifters", href: "https://www.syslifters.com/" },
          { title: "h8mail", href: "https://github.com/khast3x/h8mail" },
          { title: "dedigger", href: "https://www.dedigger.com/" },
          {
            title: "Search public S3 buckets",
            href: "https://grayhatwarfare.com/",
          },
          {
            title:
              "Most popular Google Hacking Techniques - Top Google Dorks and Hacks",
            href: "https://securitytrails.com/blog/google-hacking-techniques",
          },
          {
            title: "Google Hacking Database",
            href: "https://www.exploit-db.com/google-hacking-database",
          },
          {
            title: "Fake details online generator",
            href: "https://fakedetail.com/",
          },
          {
            title: "Fake profile generator",
            href: "https://meragor.com/en/profile-generator",
          },
          { title: "Social Media Simulators", href: "https://zeoob.com/" },
          {
            title: "Holehe - email to registered accounts",
            href: "https://github.com/megadose/holehe",
          },
          {
            title: "Infosec Resources",
            href: "https://resources.infosecinstitute.com/",
          },
          {
            title: "Hacking gear and media - Hak5",
            href: "https://shop.hak5.org/",
          },
          { title: "Verif Tools", href: "https://www.verif.tools/" },
          { title: "Wigle.net", href: "https://wigle.net/" },
        ],
      },
      {
        title: "Pentesting sites",
        columns: 2,
        links: [
          {
            title: "OverTheWire wargames",
            href: "https://overthewire.org/wargames",
          },
          { title: "Deus x64", href: "https://deusx64.ai/" },
          { title: "W3Challs", href: "https://w3challs.com/" },
          { title: "Hellbound Hacker", href: "https://hbh.sh/" },
          { title: "Slavehack 2", href: "http://www.slavehack.com/" },
          { title: "CTF365", href: "https://ctf365.com/" },
          { title: "Reversing.kr", href: "http://reversing.kr/" },
          {
            title: "DefendTheWeb",
            href: "https://defendtheweb.net/?hackthis",
          },
          { title: "Crackmes.one", href: "https://crackmes.one/" },
          { title: "RET2 WarGames", href: "https://wargames.ret2.systems/" },
          { title: "pwnable.kr", href: "https://pwnable.kr/" },
          { title: "ROP Emporium", href: "https://ropemporium.com/" },
          { title: "0x0539", href: "https://0x0539.net/" },
          {
            title: "Exploit Education",
            href: "https://exploit.education/",
          },
          { title: "Pwn Adventure", href: "https://pwnadventure.com/" },
        ],
      },
      {
        title: "Certifications",
        columns: 2,
        links: [
          {
            title: "CEH (Certified Ethical Hacker)",
            href: "https://www.eccouncil.org/programs/certified-ethical-hacker-ceh/",
          },
          {
            title: "OSCP (Offensive Security Certified Professional)",
            href: "https://www.offensive-security.com/pwk-oscp/",
          },
          { title: "GIAC", href: "https://www.giac.org/" },
          {
            title: "GPEN",
            href: "https://www.giac.org/certifications/penetration-tester-gpen/",
          },
        ],
      },
      {
        title: "Forensics (DFIR)",
        columns: 2,
        links: [
          {
            title: "Awesome Malware Analysis",
            href: "https://github.com/rshipp/awesome-malware-analysis",
          },
          {
            title: "Awesome Forensics",
            href: "https://github.com/Cugu/awesome-forensics",
          },
          { title: "Malware Decoder", href: "https://malwaredecoder.com/" },
          {
            title: "Collection of malware source code",
            href: "https://github.com/vxunderground/MalwareSourceCode",
          },
          {
            title: "Reverse Engineering Malware 101",
            href: "https://securedorg.github.io/RE101/",
          },
          {
            title: "Reverse Engineering Malware 102",
            href: "https://securedorg.github.io/RE102/",
          },
          {
            title: "SIFT Workstation",
            href: "https://digital-forensics.sans.org/community/downloads",
          },
          {
            title: "Live Malware samples",
            href: "https://github.com/ytisf/theZoo",
          },
          {
            title: "Tips for Reverse-Engineering Malicious Code",
            href: "https://digital-forensics.sans.org/media/reverse-engineering-malicious-code-tips.pdf",
          },
          {
            title: "TheXcellerator",
            href: "https://xcellerator.github.io/categories/reverse_engineering/",
          },
          {
            title: "IDA Pro",
            href: "https://www.hex-rays.com/products/ida/",
          },
          {
            title: "All IDA Pro versions",
            href: "http://xjepeflts2qwhqb77bw5vj6xguve56rpyeoxibztd7t7fehxxowt5fad.onion/",
            note: "use Tor browser",
            tag: "onion",
          },
          { title: "Hopper Disassembler", href: "https://www.hopperapp.com/" },
          { title: "x64dbg", href: "https://x64dbg.com/" },
          {
            title: "Ghidra",
            href: "https://ghidra-sre.org/",
            note: "by NSA",
          },
          { title: "VirusTotal", href: "https://www.virustotal.com/" },
          { title: "Frida", href: "https://frida.re/" },
          {
            title: "Yogesh Khatri’s forensics",
            href: "https://www.swiftforensics.com/",
          },
          {
            title: "APKtool - Reverse engineering Android",
            href: "https://ibotpeaches.github.io/Apktool/",
          },
          {
            title: "The Cyber Swiss Army Knife",
            href: "https://github.com/gchq/CyberChef",
            note: "by GCHQ",
          },
          {
            title:
              "Fast Forensic Triage Using Centralised Thumbnail Caches on Windows Operating Systems",
            href: "https://www.docdroid.net/LjYZPj5/forensics-pdf",
          },
          { title: "Tuts 4 You", href: "https://tuts4you.com/" },
        ],
      },
      {
        title: "Networking",
        columns: 2,
        links: [
          {
            title: "RFC 8446 (TLS 1.3)",
            href: "https://tools.ietf.org/html/rfc8446",
          },
          {
            title: "RFC 9293 (TCP/IP)",
            href: "https://www.rfc-editor.org/rfc/rfc9293.html",
          },
          {
            title: "RFC 768 (UDP)",
            href: "https://datatracker.ietf.org/doc/html/rfc768",
          },
          {
            title: "RFC 1459 (IRC)",
            href: "https://datatracker.ietf.org/doc/html/rfc1459",
          },
          { title: "DNS", href: "https://www.statdns.com/rfc/" },
          {
            title: "SAML",
            href: "https://wiki.oasis-open.org/security/FrontPage",
          },
          { title: "Pi-hole", href: "https://pi-hole.net/" },
          {
            title: "StevenBlack’s hosts",
            href: "https://github.com/StevenBlack/hosts",
          },
          { title: "OpenWrt", href: "https://openwrt.org/" },
          { title: "DD-WRT", href: "https://dd-wrt.com/" },
          { title: "FreshTomato", href: "https://www.freshtomato.org/" },
        ],
      },
    ],
  },
  {
    title: "Privacy",
    columns: 2,
    links: [
      {
        title:
          "Privacy and security baseline for personal Windows 10 and Windows 11",
        href: "https://github.com/troennes/private-secure-windows",
      },
      { title: "Security List", href: "https://security-list.js.org/" },
      { title: "Teaching Privacy", href: "https://teachingprivacy.org/" },
      {
        title: "USASOC Identity Management",
        href: "https://www.soc.mil/IdM/publications/IdMpubs.html",
      },
      {
        title: "security in-a-box",
        href: "https://securityinabox.org/en/",
      },
      {
        title: "undergroundwires/privacy.sexy",
        href: "https://github.com/undergroundwires/privacy.sexy",
      },
      {
        title: "pluja/awesome-privacy",
        href: "https://github.com/pluja/awesome-privacy#contents",
      },
      { title: "Digital Defense", href: "https://digital-defense.io/" },
      { title: "Awesome Privacy", href: "https://awesome-privacy.xyz/" },
      {
        title: "Debian privacy issues",
        href: "https://wiki.debian.org/PrivacyIssues",
      },
      { title: "Privacy is Sexy", href: "https://privacy.sexy/" },
      {
        title: "Windows 11 Debloat / Privacy Guide",
        href: "https://github.com/TheWorldOfPC/Windows11-Debloat-Privacy-Guide",
      },
      {
        title: "The Hitchhiker’s Guide to Online Anonymity",
        href: "https://anonymousplanet.org/guide.html",
      },
      { title: "Reclaim Your Face", href: "https://reclaimyourface.eu/" },
      {
        title: "Email self-defense",
        href: "https://emailselfdefense.fsf.org/",
      },
      { title: "GPG Tutorial", href: "https://futureboy.us/pgp.html" },
      { title: "PGP Tool", href: "https://pgptool.org/" },
      { title: "privacytools.io", href: "https://www.privacytools.io/" },
      {
        title: "The GNU Privacy Handbook",
        href: "https://www.gnupg.org/gph/en/manual/book1.html",
      },
      { title: "Prism Break", href: "https://prism-break.org/" },
      {
        title: "Using YubiKey as a SmartCard for GPG and SSH",
        href: "https://github.com/drduh/YubiKey-Guide",
      },
      { title: "Deflect", href: "https://deflect.ca/" },
      {
        title: "The Paranoid’s Bible",
        href: "https://paranoidsbible.tumblr.com/library",
      },
      {
        title:
          "Biometric and Behavioural Mass Surveillance in EU Member States",
        href: "https://www.greens-efa.eu/biometricsurveillance/",
      },
      {
        title: "Magic Wormhole",
        href: "https://github.com/magic-wormhole/magic-wormhole",
      },
      { title: "DigDeeper", href: "https://digdeeper.neocities.org/" },
      { title: "5SIM", href: "https://5sim.net/" },
      { title: "uBlock", href: "https://github.com/gorhill/uBlock" },
      { title: "Snowflake", href: "https://snowflake.torproject.org/" },
      {
        title: "JustWhatsTheData",
        href: "https://justwhatsthedata.github.io/",
      },
      { title: "Libreboot", href: "https://libreboot.org/" },
      { title: "PGP keysheet", href: "https://keysheet.net/" },
      { title: "coreboot", href: "https://coreboot.org/" },
      { title: "Canoeboot", href: "https://canoeboot.org/" },
      { title: "1vyrain", href: "https://1vyra.in/" },
      { title: "KYCnot.me", href: "https://kycnot.me/" },
    ],
    subcategories: [
      {
        title: "Steganography",
        columns: 1,
        links: [
          {
            title: "imgconceal",
            href: "https://tbpaolini.github.io/imgconceal/",
          },
        ],
      },
      {
        title: "Decentralization",
        columns: 2,
        links: [
          { title: "Monero", href: "https://www.getmonero.org/" },
          { title: "Nostr", href: "https://nostr.com/" },
          {
            title: "Ethereum Name Service",
            href: "https://app.ens.domains/",
          },
          { title: "Namecoin", href: "https://www.namecoin.org/" },
          { title: "Pest", href: "http://pestnet.io/" },
          { title: "Lokinet", href: "https://lokinet.org/" },
          {
            title: "Hypercore Protocol",
            href: "https://hypercore-protocol.org/",
          },
          { title: "Handshake", href: "https://hsd-dev.org/" },
          { title: "ZeroNet", href: "https://zeronet.io/" },
          { title: "IPFS", href: "https://ipfs.io/" },
          { title: "dat Foundation", href: "https://dat.foundation/" },
          { title: "I2P", href: "https://geti2p.net/" },
          {
            title: "Project Gemini",
            href: "https://gemini.circumlunar.space/",
          },
          { title: "Scuttlebutt", href: "https://scuttlebutt.nz/" },
          { title: "LibreMesh", href: "https://libremesh.org/" },
          { title: "cjdns", href: "https://github.com/cjdelisle/cjdns" },
          {
            title: "cjdns on OpenWRT",
            href: "https://phillymesh.net/2016/03/31/cjdns-on-openwrt-part-1-installing-openwrt-on-the-wd-n600/",
          },
        ],
      },
      {
        title: "DNS services",
        columns: 2,
        links: [
          { title: "Sarek", href: "https://sarek.fi/" },
          { title: "DDoS Guard", href: "https://ddos-guard.net/" },
          { title: "1984", href: "https://1984.is/" },
          { title: "Njalla Domains", href: "https://njal.la/domains/" },
          { title: "NextDNS", href: "https://nextdns.io/" },
          { title: "Quad9", href: "https://www.quad9.net/" },
          { title: "DNSLog", href: "http://dnslog.cn/" },
        ],
      },
      {
        title: "Email",
        columns: 1,
        links: [
          { title: "Mail-in-a-Box", href: "https://mailinabox.email/" },
          {
            title: "DIY Mail",
            href: "https://computer.rip/2021-12-26-diy-mail.html",
          },
          { title: "MX Lookup", href: "https://mxtoolbox.com/" },
        ],
      },
      {
        title: "Disposable emails",
        columns: 2,
        links: [
          { title: "LuxusMail", href: "https://luxusmail.org/" },
          { title: "myTrashMail", href: "http://mytrashmail.com/" },
          { title: "Guerrilla Mail", href: "https://www.guerrillamail.com/" },
          { title: "TempMails", href: "https://www.temp-mails.com/" },
          { title: "Fake Email", href: "https://email-fake.com/" },
          { title: "Maildrop", href: "https://maildrop.cc/" },
          { title: "Temp Mail", href: "https://temp-mail.org/" },
          {
            title: "Smail Pro",
            href: "https://smailpro.com/temporary-email",
          },
          { title: "YOPmail", href: "https://yopmail.com/" },
          {
            title: "Mail for Spam",
            href: "https://www.mailforspam.com/",
          },
          { title: "Email on Deck", href: "https://www.emailondeck.com/" },
          { title: "Mailnesia", href: "https://mailnesia.com/" },
        ],
      },
      {
        title: "Phone numbers & SMS",
        columns: 3,
        links: [
          { title: "crypton", href: "https://crypton.sh/" },
          { title: "VirtualSIM", href: "https://virtualsim.co/" },
          { title: "Textverified", href: "https://www.textverified.com/" },
          { title: "7SIM", href: "https://7sim.net/" },
          { title: "SMS-Receive.net", href: "https://sms-receive.net/" },
          {
            title: "Receive SMS Online",
            href: "https://receivesmsonline.in/",
          },
          { title: "Groovl", href: "https://www.groovl.com/" },
          { title: "Sellaite", href: "https://sms.sellaite.com/" },
          { title: "5SIM", href: "https://5sim.net/" },
          { title: "Proovl", href: "https://www.proovl.com/numbers" },
          { title: "TempMails SMS", href: "https://www.temp-mails.com/" },
          {
            title: "FreeReceiveSMSOnline.com",
            href: "https://freereceivesmsonline.com/",
          },
          { title: "SMSget", href: "https://smsget.net/free/en/" },
          {
            title: "Free Online Phone",
            href: "https://www.freeonlinephone.org/",
          },
        ],
      },
      {
        title: "Gift cards",
        columns: 2,
        links: [
          { title: "Bitrefill", href: "https://www.bitrefill.com/" },
          {
            title: "Digital Goods",
            href: "https://digitalgoods.proxysto.re/",
          },
        ],
      },
      {
        title: "Communication",
        columns: 2,
        links: [
          { title: "Telegram", href: "https://telegram.org/" },
          { title: "XMPP", href: "https://xmpp.org/" },
          { title: "OTR", href: "https://wiki.xmpp.org/web/OTR" },
          { title: "Briar", href: "https://briarproject.org/" },
          {
            title: "Ricochet Refresh",
            href: "https://www.ricochetrefresh.net/",
          },
          {
            title: "Internet Relay Chat",
            href: "https://www.rfc-editor.org/rfc/rfc1459",
            altLinks: [
              { label: "Rizon", href: "https://rizon.net/info/access" },
              { label: "Freenode", href: "https://freenode.net/" },
              { label: "OFTC", href: "https://www.oftc.net/" },
            ],
          },
          { title: "#irchelp", href: "https://www.irchelp.org/" },
        ],
      },
      {
        title: "VPN stuff",
        columns: 2,
        links: [
          { title: "Safing", href: "https://safing.io/" },
          { title: "Azire", href: "https://www.azirevpn.com/" },
          { title: "WireGuard", href: "https://www.wireguard.com/" },
          { title: "Mullvad", href: "https://mullvad.net/" },
          { title: "Njalla", href: "https://njal.la/vpn/" },
          { title: "Algo", href: "https://github.com/trailofbits/algo" },
          { title: "OpenVPN", href: "https://openvpn.net/" },
          { title: "Tunnelblick", href: "https://tunnelblick.net/" },
        ],
      },
      {
        title: "Hosting",
        groups: [
          {
            title: "Website",
            columns: 2,
            links: [
              { title: "Bahnhof", href: "https://bahnhof.se/" },
              { title: "PRQ", href: "https://prq.se/" },
              { title: "Shinjiru", href: "https://www.shinjiru.com/" },
              { title: "Njalla", href: "https://njal.la/" },
              { title: "beget", href: "https://beget.com/" },
              { title: "KolymaNET", href: "https://www.kolyma.org/" },
              { title: "1984", href: "https://1984.is/" },
              { title: "NiceVPS", href: "https://nicevps.net/" },
              { title: "FlokiNET", href: "https://flokinet.is/" },
              { title: "Svea", href: "https://svea.net/" },
              { title: "PRIVEX", href: "https://privex.io/" },
              { title: "BuyVM", href: "https://buyvm.net/" },
            ],
          },
          {
            title: "Self",
            columns: 2,
            links: [
              {
                title: "Grow Your Own Services",
                href: "https://growyourown.services/",
              },
              {
                title: "FreedomBox",
                href: "https://wiki.debian.org/FreedomBox/Features",
              },
              { title: "Homelab OS", href: "https://homelabos.com/" },
              { title: "LibreServer", href: "https://libreserver.org/" },
              { title: "YunoHost", href: "https://yunohost.org/" },
              { title: "Jami", href: "https://jami.net/" },
              { title: "Retroshare", href: "https://retroshare.cc/" },
              { title: "mailcow", href: "https://mailcow.email/" },
              {
                title: "Dovecot IMAP & POP3",
                href: "https://www.dovecot.org/",
              },
              { title: "InspIRCd", href: "https://www.inspircd.org/" },
              { title: "friendica", href: "https://friendi.ca/" },
              {
                title: "Hubzilla",
                href: "https://hubzilla.org/page/hubzilla/discover",
              },
              { title: "Teddit", href: "https://teddit.net/" },
              {
                title: "Jitsi Meet",
                href: "https://jitsi.org/Projects/JitsiMeet",
              },
              { title: "ejabberd", href: "https://www.ejabberd.im/" },
              { title: "NewsBlur", href: "https://www.newsblur.com/" },
              { title: "ownCloud", href: "https://owncloud.org/" },
              { title: "Syncthing", href: "https://syncthing.net/" },
              { title: "SOGo", href: "https://www.sogo.nu/" },
              { title: "Bitwarden", href: "https://bitwarden.com/" },
              { title: "yacy", href: "https://yacy.net/" },
              {
                title: "DokuWiki",
                href: "https://www.dokuwiki.org/DokuWiki",
              },
            ],
          },
        ],
      },
      {
        title: "Operating systems",
        columns: 3,
        links: [
          { title: "openEuler", href: "https://www.openeuler.org/en/" },
          { title: "Whonix", href: "https://www.whonix.org/" },
          { title: "Qubes OS", href: "https://www.qubes-os.org/" },
          { title: "Tails", href: "https://tails.boum.org/" },
          { title: "Debian", href: "https://debian.org/" },
          {
            title: "Devuan",
            href: "https://www.devuan.org/",
            note: "say no to systemd bloat",
            altLinks: [
              { label: "nosystemd.org", href: "https://nosystemd.org/" },
            ],
          },
          { title: "ALT Linux", href: "https://en.altlinux.org/" },
          { title: "Astra Linux", href: "https://astralinux.ru/en/" },
          { title: "deepin", href: "https://www.deepin.org/en/" },
          { title: "China UOS", href: "https://www.chinauos.com/" },
          {
            title: "Ubuntu Kylin",
            href: "https://www.ubuntukylin.com/?lang=en",
          },
          { title: "Runtu", href: "https://runtu.org/" },
          { title: "ROSA Linux", href: "https://www.rosalinux.ru/" },
        ],
      },
      {
        title: "Web browsers",
        columns: 2,
        links: [
          {
            title: "Tor Browser",
            href: "https://www.torproject.org/download/",
          },
          { title: "Brave", href: "https://brave.com/" },
          { title: "Kagi Orion", href: "https://kagi.com/orion/" },
          { title: "Pale Moon", href: "https://www.palemoon.org/" },
          {
            title: "Vivaldi",
            href: "https://vivaldi.com/",
            note: "closed source",
          },
          {
            title: "Firefox",
            href: "https://www.mozilla.org/en-US/firefox/",
            note: "beware of default telemetry data",
            altLinks: [
              { label: "Profilemaker", href: "https://ffprofile.com/" },
            ],
          },
          {
            title: "unGoogled Chromium",
            href: "https://github.com/Eloston/ungoogled-chromium",
          },
          {
            title: "Mullvad Browser",
            href: "https://mullvad.net/en/browser",
          },
        ],
        groups: [
          {
            title: "Tests",
            columns: 2,
            links: [
              { title: "Device Info", href: "https://www.deviceinfo.me/" },
              { title: "BrowserLeaks", href: "https://browserleaks.com/" },
              { title: "IPleak", href: "https://ipleak.net/" },
              { title: "DNS leak test", href: "https://dnsleaktest.com/" },
              {
                title: "Ad Blocker test",
                href: "https://d3ward.github.io/toolz/adblock.html",
              },
              {
                title: "CreepJS",
                href: "https://abrahamjuliot.github.io/creepjs/",
              },
              {
                title:
                  "Disabling JavaScript Won’t Save You from Fingerprinting",
                href: "https://fingerprintjs.com/blog/disabling-javascript-wont-stop-fingerprinting/",
              },
              { title: "CSS Fingerprint", href: "https://csstracking.dev/" },
              {
                title:
                  "Exploring the privacy threats of browser extension fingerprinting",
                href: "https://www.researchgate.net/publication/339492982_Carnus_Exploring_the_Privacy_Threats_of_Browser_Extension_Fingerprinting",
              },
            ],
          },
        ],
      },
      {
        title: "Search engines",
        columns: 2,
        links: [
          { title: "Same Energy", href: "https://same.energy/" },
          { title: "Yandex", href: "https://yandex.com/search" },
          { title: "Kagi", href: "https://kagi.com/", note: "paid" },
          {
            title: "Brave Search",
            href: "https://search.brave.com/",
            note: "requires JavaScript enabled to display image results",
          },
          {
            title: "metaGer",
            href: "https://metager.org/",
            note: "now paid",
          },
          { title: "wiby", href: "https://wiby.org/" },
          { title: "YaCy", href: "https://yacy.net/" },
          { title: "Marginalia", href: "https://search.marginalia.nu/" },
        ],
      },
    ],
  },
  {
    title: "Websites",
    subcategories: [
      {
        title: "Tools",
        columns: 2,
        links: [
          {
            title: "Transparent Textures",
            href: "https://transparenttextures.com/",
          },
          {
            title: "Gradient generator",
            href: "https://www.joshwcomeau.com/gradient-generator/",
          },
        ],
      },
      {
        title: "Feeds",
        columns: 2,
        links: [
          { title: "RSS", href: "http://cyber.harvard.edu/rss/rss.html" },
          {
            title: "Introduction to Atom",
            href: "https://validator.w3.org/feed/docs/atom.html",
          },
          {
            title: "Atom syndication spec",
            href: "https://tools.ietf.org/html/rfc4287",
          },
          {
            title: "h-feed microformat",
            href: "https://microformats.org/wiki/h-feed",
          },
          { title: "JSON", href: "https://jsonfeed.org/" },
          { title: "OPML spec", href: "http://dev.opml.org/spec2.html" },
          { title: "twtxt", href: "https://github.com/buckket/twtxt" },
        ],
        groups: [
          {
            title: "Readers",
            columns: 3,
            links: [
              { title: "Newsboat", href: "https://newsboat.org/" },
              {
                title: "Sfeed",
                href: "https://codemadness.org/sfeed-simple-feed-parser.html",
              },
              { title: "Tiny Tiny RSS", href: "https://tt-rss.org/" },
              {
                title: "spaRSS",
                href: "https://github.com/Etuldan/spaRSS",
              },
              { title: "selfoss", href: "https://selfoss.aditu.de/" },
              {
                title: "FeedReader",
                href: "https://jangernert.github.io/FeedReader/",
              },
              { title: "Aperture", href: "https://aperture.p3k.io/" },
              { title: "Monocle", href: "https://monocle.p3k.io/" },
              { title: "Thunderbird", href: "https://www.thunderbird.net/" },
              { title: "NetNewsWire", href: "https://netnewswire.com/" },
            ],
          },
          {
            title: "Generators",
            columns: 2,
            links: [
              {
                title: "feedparser",
                href: "https://github.com/rubycocos/feedparser",
              },
              {
                title: "SimplePie",
                href: "https://github.com/simplepie/simplepie/",
              },
            ],
          },
        ],
      },
      {
        title: "Static site generators",
        columns: 2,
        links: [
          { title: "Astro", href: "https://astro.build/" },
          { title: "Jekyll", href: "https://jekyllrb.com/" },
          { title: "Hugo", href: "https://gohugo.io/" },
          { title: "Eleventy", href: "https://www.11ty.dev/" },
          { title: "Gatsby", href: "https://www.gatsbyjs.com/" },
          { title: "Grav", href: "https://getgrav.org/" },
          { title: "Zola", href: "https://www.getzola.org/" },
          { title: "Soupault", href: "https://soupault.app/" },
        ],
      },
    ],
  },
  {
    title: "Hardware",
    subcategories: [
      {
        title: "Computers",
        columns: 2,
        links: [
          { title: "Libre-SOC", href: "https://libre-soc.org/" },
          { title: "OLIMEX", href: "https://www.olimex.com/" },
          { title: "System 76", href: "https://system76.com/" },
          { title: "Sipeed", href: "https://www.sipeed.com/" },
          {
            title: "Lagrange Project",
            href: "http://xn--80aaigiuhtcjlgw.xn--p1ai/",
          },
          { title: "Edelweiss", href: "https://edelweiss-tech.ru/" },
          { title: "Puri.sm", href: "https://puri.sm/" },
          { title: "Talos II", href: "https://www.raptorcs.com/TALOSII/" },
          {
            title: "Novena",
            href: "https://kosagi.com/w/index.php?title=Novena_Main_Page",
          },
          { title: "MNT Research", href: "https://mntre.com/" },
          { title: "Framework laptop", href: "https://frame.work/" },
          { title: "Shakti", href: "https://shakti.org.in/" },
          { title: "GPD Pocket", href: "http://www.gpd.hk/" },
          {
            title: "PowerPC Notebook",
            href: "https://www.powerpc-notebook.org/",
          },
          { title: "Arduino", href: "https://www.arduino.cc/" },
          {
            title: "SiFive HiFive",
            href: "https://www.sifive.com/products/freedom/",
          },
          { title: "Raspberry Pi", href: "https://www.raspberrypi.org/" },
          { title: "lowRISC", href: "https://www.lowrisc.org/" },
          { title: "Loongson CPU", href: "https://www.loongson.cn/EN" },
          {
            title: "Elbrus CPU",
            href: "http://www.mcst.ru/chips?f%5B0%5D=field_availability%3A33",
          },
          { title: "Gigatron", href: "https://gigatron.io/" },
        ],
      },
      {
        title: "RISC-V",
        columns: 2,
        links: [
          { title: "RISC-V", href: "https://riscv.org/risc-v-cores/" },
          {
            title: "Nuclei RISC-V",
            href: "https://www.nucleisys.com/product.php",
          },
          { title: "Bouffalo Lab", href: "https://en.bouffalolab.com/" },
          { title: "Espressif", href: "https://www.espressif.com/" },
          { title: "GigaDevice", href: "https://www.gd32mcu.com/en" },
          { title: "SOPHGO", href: "https://en.sophgo.com/" },
          {
            title: "Nanjing Zhongke Micro",
            href: "https://www.njzkwiot.com/",
          },
          { title: "WCH", href: "https://wch-ic.com/" },
          { title: "MounRiver Studio IDE", href: "http://www.mounriver.com/" },
          { title: "Bluetrum", href: "https://www.bluetrum.com/" },
          { title: "Canaan", href: "https://www.canaan.io/" },
          {
            title: "China Mobile Xinsheng Technology",
            href: "https://www.xinshengcmiot.cn/",
          },
          {
            title: "Huawei HiSilicon",
            href: "https://www.hisilicon.com/en",
          },
          {
            title: "Spike RISC-V simulator",
            href: "https://github.com/riscv-software-src/riscv-isa-sim",
          },
          {
            title: "Dromajo - Esperanto Technology’s RISC-V Reference Model",
            href: "https://github.com/chipsalliance/dromajo",
          },
          { title: "lowRISC", href: "https://lowrisc.org/" },
        ],
      },
      {
        title: "Mobile",
        columns: 2,
        links: [
          { title: "Fairphone", href: "https://www.fairphone.com/" },
          {
            title: "Purism Librem 5",
            href: "https://puri.sm/products/librem-5/",
          },
          {
            title: "PinePhone",
            href: "https://www.pine64.org/pinephone/",
          },
          { title: "Jolla", href: "https://jolla.com/" },
          {
            title: "F(x)tec Pro¹ X",
            href: "https://www.fxtec.com/pro1x",
          },
          {
            title: "Cosmo Communicator",
            href: "https://store.planetcom.co.uk/products/cosmo-communicator",
          },
          { title: "Neo900", href: "https://neo900.org/" },
        ],
        groups: [
          {
            title: "Software",
            columns: 2,
            links: [
              { title: "AsteroidOS", href: "https://asteroidos.org/" },
              { title: "PostmarketOS", href: "https://postmarketos.org/" },
              { title: "Tizen", href: "https://www.tizen.org/" },
              { title: "KaiOS", href: "https://www.kaiostech.com/" },
              { title: "Sailfish OS", href: "https://sailfishos.org/" },
              { title: "Ubuntu Touch", href: "https://ubports.com/" },
              { title: "LineageOS", href: "https://lineageos.org/" },
              { title: "microG", href: "https://microg.org/" },
              { title: "/e/", href: "https://e.foundation/" },
              { title: "F-Droid", href: "https://f-droid.org/" },
              {
                title: "iOS jailbreaking",
                href: "https://ios.cfw.guide/",
                altLinks: [
                  { label: "palera1n", href: "https://palera.in/" },
                  { label: "checkra1n", href: "https://checkra.in/" },
                  { label: "unc0ver", href: "https://unc0ver.dev/" },
                  { label: "Odyssey", href: "https://theodyssey.dev/" },
                  {
                    label: "Fugu14",
                    href: "https://github.com/LinusHenze/Fugu14",
                  },
                ],
              },
              {
                title:
                  "Apple’s iOS, iPadOS, watchOS, tvOS and audioOS firmware",
                href: "https://ipsw.me/",
              },
              { title: "Cydia", href: "https://cydia.saurik.com/" },
              { title: "Sileo", href: "https://getsileo.app/" },
              { title: "CopperheadOS", href: "https://copperhead.co/" },
              { title: "CalyxOS", href: "https://calyxos.org/" },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Development",
    columns: 2,
    links: [
      { title: "Try It Online", href: "https://tio.run/" },
      {
        title:
          "Pascal for small machines : Pascal, UCSD, Turbo, Delphi, Freepascal, Oberon",
        href: "http://pascal.hansotten.com/",
      },
    ],
    subcategories: [
      {
        title: "OSdev",
        columns: 2,
        links: [
          { title: "OSDev.org", href: "https://wiki.osdev.org/" },
          {
            title: "8086 Assembly Programming",
            href: "https://www.chibialiens.com/8086/",
          },
          {
            title: "Intel manuals",
            href: "https://software.intel.com/en-us/articles/intel-sdm/",
          },
          {
            title: "AMD manuals",
            href: "https://developer.amd.com/resources/developer-guides-manuals/",
          },
          {
            title: "ARM manuals",
            href: "https://developer.arm.com/documentation",
          },
          { title: "RVspace", href: "https://rvspace.org/" },
          {
            title: "RISC-V Bytes",
            href: "https://danielmangum.com/categories/risc-v-bytes/",
          },
          {
            title: "The PowerPC Compiler Writer’s Guide",
            href: "https://cr.yp.to/2005-590/powerpc-cwg.pdf",
          },
          {
            title: "MIPS assembly",
            href: "https://en.wikibooks.org/wiki/MIPS_Assembly",
          },
          {
            title: "Motorola M68000 family Programmer’s Reference Manual",
            href: "https://www.nxp.com/files-static/archives/doc/ref_manual/M68000PRM.pdf",
          },
          {
            title: "USB 2.0 specs",
            href: "https://www.usb.org/document-library/usb-20-specification",
          },
          {
            title: "The PCI ID Repository",
            href: "https://pci-ids.ucw.cz/",
          },
          { title: "PCIlookup", href: "https://www.pcilookup.com/" },
          { title: "Genode OS framework", href: "https://genode.org/" },
          { title: "Project Oberon", href: "http://www.projectoberon.net/" },
          { title: "ArchiveOS", href: "https://archiveos.org/" },
          {
            title: "Guidebook GUI Gallery",
            href: "https://guidebookgallery.org/",
          },
          { title: "Chips and Cheese", href: "https://chipsandcheese.com/" },
          {
            title: "Beej’s Guide to Network Programming",
            href: "https://beej.us/guide/bgnet/html/",
          },
          {
            title: "microkerneldude",
            href: "https://microkerneldude.org/",
          },
          { title: "Bochs", href: "https://bochs.sourceforge.io/" },
          {
            title: "Using the initial RAM disk (initrd)",
            href: "https://docs.kernel.org/admin-guide/initrd.html",
          },
          {
            title: "Linux initial RAM disk (initrd) overview",
            href: "https://developer.ibm.com/articles/l-initrd/",
          },
          {
            title: "Roll your own toy UNIX-clone OS",
            href: "http://www.jamesmolloy.co.uk/tutorial_html/",
          },
          {
            title: "Writing My Own Boot Loader",
            href: "https://dev.to/frosnerd/writing-my-own-boot-loader-3mld",
          },
          {
            title: "Writing My Own VGA Driver",
            href: "https://dev.to/frosnerd/writing-my-own-vga-driver-22nn",
          },
          {
            title: "Writing My Own Keyboard Driver",
            href: "https://dev.to/frosnerd/writing-my-own-keyboard-driver-16kh",
          },
          {
            title: "Writing My Own Shell",
            href: "https://dev.to/frosnerd/writing-my-own-shell-1a7p",
          },
          {
            title: "Writing My Own Dynamic Memory Management",
            href: "https://dev.to/frosnerd/writing-my-own-dynamic-memory-management-361g",
          },
          {
            title: "BeOS - The Ultimate Collection",
            href: "https://archive.org/details/beos-the-ultimate-collection_2020-12-22",
          },
          {
            title:
              "Solaris Service Management Facility: Modern System Startup and Administration",
            href: "https://www.usenix.org/legacy/events/lisa05/tech/full_papers/adams/adams_html/index.html",
          },
          {
            title: "Operating Systems: Timeline and Family Tree",
            href: "https://eylenburg.github.io/os_familytree.htm",
          },
          { title: "OpenXP", href: "https://theopenxp.org/" },
        ],
        groups: [
          {
            title: "Hobby OS",
            columns: 2,
            links: [
              { title: "SymbOS", href: "https://symbos.org/" },
              { title: "Phantom OS", href: "http://phantomos.org/" },
              { title: "ReactOS", href: "https://reactos.org/" },
              { title: "Collapse OS", href: "http://collapseos.org/" },
              {
                title: "Inferno",
                href: "https://github.com/inferno-os/inferno-os",
              },
              { title: "Plan9", href: "http://p9f.org/" },
              { title: "Jehanne", href: "http://jehanne.h--k.it/" },
              { title: "Haiku", href: "https://www.haiku-os.org/" },
              { title: "SerenityOS", href: "https://serenityos.org/" },
              { title: "HelenOS", href: "http://www.helenos.org/" },
              { title: "SkiftOS", href: "https://skiftos.org/" },
              { title: "AROS", href: "https://aros.sourceforge.io/" },
              { title: "Asuro", href: "https://spexeah.com/project?id=1" },
              {
                title: "XenevaOS",
                href: "https://github.com/manaskamal/XenevaOS",
              },
              {
                title: "MonaOS",
                href: "https://www.monaos.org/",
                note: "by Higepon Taro Minowa",
              },
              {
                title: "Sortix",
                href: "https://sortix.org/",
                note: "by Jonas Termansen",
              },
              {
                title: "Visopsys",
                href: "https://visopsys.org/",
                note: "by Andy McLaughlin",
              },
              {
                title: "TempleOS",
                href: "https://templeos.org/",
                note: "by Terry A. Davis",
              },
              {
                title: "egos-2000",
                href: "https://github.com/yhzhang0128/egos-2000",
              },
            ],
          },
        ],
      },
      {
        title: "Game dev",
        columns: 2,
        links: [
          { title: "Marc ten Bosch", href: "https://marctenbosch.com/" },
          {
            title: "Ars Phantasia",
            href: "https://arsphantasia.wordpress.com/2014/02/20/hexcrawl-resources/",
          },
          { title: "The Alexandrian", href: "http://thealexandrian.net/" },
          {
            title: "Amit Patel’s Red Blob Games",
            href: "http://www.redblobgames.com/",
          },
          {
            title: "Fantasy & Science Fiction for Storytellers",
            href: "https://mythcreants.com/",
          },
          {
            title: "Neon Helium Productions",
            href: "http://nehe.gamedev.net/",
          },
          { title: "LibreGameWiki", href: "https://libregamewiki.org/" },
          { title: "OpenTTD", href: "https://www.openttd.org/" },
          { title: "Freeciv", href: "http://www.freeciv.org/" },
          { title: "Battle for Wesnoth", href: "https://www.wesnoth.org/" },
          {
            title: "Video Game Preservation",
            href: "https://github.com/videogamepreservation",
          },
          { title: "watabou", href: "https://watabou.itch.io/" },
          {
            title: "GameCopyWorld",
            href: "https://www.gamecopyworld.com/",
          },
          {
            title: "Mapgen4",
            href: "https://www.redblobgames.com/maps/mapgen4/",
          },
          {
            title: "Unknown Cheats",
            href: "https://www.unknowncheats.me/",
          },
          {
            title: "FearLess Cheat Engine",
            href: "https://fearlessrevolution.com/",
          },
        ],
      },
      {
        title: "SCMs",
        columns: 1,
        links: [
          {
            title: "0xacab",
            href: "https://0xacab.org/",
            note: "a Riseup service offered for free",
          },
          { title: "Fossil", href: "https://fossil-scm.org/" },
          { title: "Gogs", href: "https://gogs.io/" },
        ],
      },
      {
        title: "Web",
        columns: 2,
        links: [
          {
            title: "Eloquent JavaScript",
            href: "https://eloquentjavascript.net/",
          },
          {
            title: "Learn web development",
            href: "https://developer.mozilla.org/en-US/docs/Learn",
          },
          {
            title: "PHP - The Right Way",
            href: "https://phptherightway.com/",
          },
          { title: "PHP Tutorial", href: "https://www.phptutorial.net/" },
          { title: "JSFiddle", href: "https://jsfiddle.net/" },
          { title: "DevDocs", href: "https://devdocs.io/" },
        ],
      },
    ],
  },
];

export function slugifyLinkHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCategoryId(category: LinkCategory): string {
  return category.id ?? slugifyLinkHeading(category.title);
}

export function getSubcategoryId(
  category: LinkCategory,
  subcategory: LinkSubcategory,
): string {
  return (
    subcategory.id ??
    `${getCategoryId(category)}-${slugifyLinkHeading(subcategory.title)}`
  );
}

export function getGroupId(
  category: LinkCategory,
  subcategory: LinkSubcategory,
  group: LinkGroup,
): string {
  return (
    group.id ??
    `${getSubcategoryId(category, subcategory)}-${slugifyLinkHeading(group.title)}`
  );
}

export function countSubcategoryLinks(subcategory: LinkSubcategory): number {
  const direct = subcategory.links?.length ?? 0;
  const grouped =
    subcategory.groups?.reduce((sum, g) => sum + g.links.length, 0) ?? 0;
  return direct + grouped;
}

export function countCategoryLinks(category: LinkCategory): number {
  const direct = category.links?.length ?? 0;
  const nested =
    category.subcategories?.reduce(
      (sum, sub) => sum + countSubcategoryLinks(sub),
      0,
    ) ?? 0;
  return direct + nested;
}

export function countAllLinks(
  categories: LinkCategory[] = LINK_CATEGORIES,
): number {
  return categories.reduce((sum, cat) => sum + countCategoryLinks(cat), 0);
}

export function getFooterWebrings(
  rings: WebringEntry[] = WEBRINGS,
): WebringEntry[] {
  return rings.filter((ring) => {
    if (ring.kind === "script") {
      return (ring.placement ?? "footer") === "footer";
    }
    const placement = ring.placement ?? "both";
    return placement === "both" || placement === "footer";
  });
}

export function getRelMeLinks(
  links: IdentityLink[] = SOCIAL_LINKS,
): IdentityLink[] {
  return links.filter((link) => link.relMe);
}
