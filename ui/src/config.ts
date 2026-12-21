type Links = {
  nav: Navlink[];
};

type Navlink = {
  name: string;
  href: string;
};

export type Guestbook = {
  success: boolean;
  data: GuestbookMessage[];
};

export type GuestbookMessage = {
  id: string;
  name: string;
  message: string;
  created_at: Date;
};

export const links: Links = {
  nav: [
    { name: "about", href: "/about" },
    { name: "posts", href: "/posts" },
    { name: "now", href: "/now" },
    { name: "links", href: "/links" },
    { name: "chess", href: "/chess" },
    { name: "guest", href: "/guest" },
  ],
};

export const CHESS_CONFIG = {
  username: "0xMorax",
  profileUrl: "https://www.chess.com/member/0xMorax",
};

export const NEKOWEB_CONFIG = {
  hostname: "morax.nekoweb.org",
  followFrameUrl: "https://nekoweb.org/frame/follow",
};

export const API_URL = import.meta.env.PROD
  ? "https://api.morax.dev"
  : "http://localhost:4000";

export const DASHBOARD_URL = import.meta.env.PROD
  ? "https://dash.morax.dev"
  : "http://localhost:3001";
