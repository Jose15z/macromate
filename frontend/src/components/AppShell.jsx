import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth, usePrefs } from "../AuthContext";
import GameIcon from "../game/art/GameIcon";
import { useGame } from "../game/GameContext";
import { useT } from "../i18n";
import Icon from "./Icon";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const SIDEBAR_KEY = "mm_sidebar_collapsed";

const SCAN = { to: "/add", icon: "log", key: "nav.log", short: "nav.logShort" };
const WITH_CAMP = [
  { to: "/", icon: "camp", key: "nav.camp", end: true },
  { to: "/diary", icon: "diary", key: "nav.diary", short: "nav.diaryShort" },
  SCAN,
  { to: "/collection", icon: "collection", key: "nav.collection", short: "nav.collectionShort" },
];
const WITHOUT_CAMP = [
  { to: "/", icon: "today", key: "nav.today", end: true },
  { to: "/diary", icon: "diary", key: "nav.diary", short: "nav.diaryShort" },
  SCAN,
  { to: "/trends", icon: "report", key: "nav.reports" },
];
const CAMP_EXTRA = [
  { to: "/kitchen", icon: "kitchen", key: "nav.kitchen" },
  { to: "/today", icon: "today", key: "nav.today" },
  { to: "/trends", icon: "report", key: "nav.reports" },
];
const PLAIN_EXTRA = [{ to: "/nutrition", icon: "today", key: "nav.nutrition" }, { to: "/recipes", icon: "recipes", key: "menu.recipes" }];
const MENU = { to: "/menu", icon: "menu", key: "nav.menu" };

function initials(profile, user) {
  const name = (profile?.display_name || user?.email || "?").trim();
  return name.charAt(0);
}

function Sidebar({ collapsed, onToggle }) {
  const { t } = useT();
  const { user, profile } = useAuth();
  const { enabled } = useGame();
  const items = enabled ? [...WITH_CAMP, ...CAMP_EXTRA, MENU] : [...WITHOUT_CAMP, ...PLAIN_EXTRA, MENU];

  return (
    <aside className={`sidebar${collapsed ? " collapsed" : ""}`} aria-label={t("nav.main")}>
      <div className="sidebar-brand">
        <NavLink to="/" className="brand" aria-label="Macro Garden" end>
          <Logo size={30} />
          <span className="brand-name">Macro Garden</span>
        </NavLink>
        <button
          type="button"
          className="icon-btn sm sidebar-collapse"
          onClick={onToggle}
          aria-label={t(collapsed ? "nav.expand" : "nav.collapse")}
          title={t(collapsed ? "nav.expand" : "nav.collapse")}
        >
          <Icon name="panelLeft" size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={`nav-item${item === SCAN ? " nav-log" : ""}`}
            aria-label={t(item.key)}
            title={collapsed ? t(item.key) : undefined}
          >
            <GameIcon name={item.icon} size={28} />
            <span className="nav-label">{t(item.key)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <ThemeToggle className="icon-btn sidebar-theme" />
        <NavLink
          to="/settings"
          className="profile-chip"
          aria-label={collapsed ? `${t("nav.profile")}: ${profile?.display_name || user?.email || ""}` : undefined}
          title={collapsed ? user?.email : undefined}
        >
          <span className="avatar" aria-hidden="true">
            {initials(profile, user)}
          </span>
          <span className="profile-text">
            <span className="profile-name">{profile?.display_name || t("nav.profile")}</span>
            <span className="profile-email">{user?.email}</span>
          </span>
        </NavLink>
      </div>
    </aside>
  );
}

function TopBar() {
  const { t } = useT();
  const { user, profile } = useAuth();
  return (
    <header className="topbar">
      <NavLink to="/" className="brand" aria-label="Macro Garden">
        <Logo size={28} />
        <span className="brand-name">Macro Garden</span>
      </NavLink>
      <div className="row">
        <ThemeToggle />
        <NavLink to="/settings" className="avatar-link" aria-label={t("nav.profile")}>
          <span className="avatar sm">{initials(profile, user)}</span>
        </NavLink>
      </div>
    </header>
  );
}

function TabBar() {
  const { t } = useT();
  const { enabled } = useGame();
  const items = [...(enabled ? WITH_CAMP : WITHOUT_CAMP), MENU];
  return (
    <nav className="tabbar" aria-label={t("nav.main")}>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={item === SCAN ? "tab-add" : "tab-item"} aria-label={item === SCAN ? t(item.key) : undefined}>
          {item === SCAN ? <span className="tab-add-circle"><GameIcon name="log" size={36} /></span> : <GameIcon name={item.icon} size={30} />}
          <span>{t(item.short || item.key)}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default function AppShell({ children }) {
  const location = useLocation();
  const { enabled, state } = useGame();
  const prefs = usePrefs();
  // on <html>, so dialogs outside the shell follow it too
  useEffect(() => {
    document.documentElement.classList.toggle("hide-kcal", prefs.hide_calories);
    return () => document.documentElement.classList.remove("hide-kcal");
  }, [prefs.hide_calories]);
  const home = enabled && location.pathname === "/";
  const mode = home ? (state && !state.started ? " on-start" : " on-camp") : "";
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === "1";
    } catch {
      return false;
    }
  });

  function toggle() {
    setCollapsed((v) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, v ? "0" : "1");
      } catch {
        /* storage blocked */
      }
      return !v;
    });
  }

  // new page: start at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className={`shell${collapsed ? " is-collapsed" : ""}${mode}${prefs.hide_targets ? " hide-targets" : ""}`}>
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <TopBar />
      <main className="content" id="main">
        <div className="content-inner">{children}</div>
      </main>
      <TabBar />
    </div>
  );
}

