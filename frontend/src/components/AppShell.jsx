import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { useT } from "../i18n";
import Icon from "./Icon";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const SIDEBAR_KEY = "mm_sidebar_collapsed";

const NAV = [
  { to: "/", icon: "home", key: "nav.dashboard", end: true },
  { to: "/diary", icon: "book", key: "nav.diary" },
  { to: "/nutrition", icon: "pie", key: "nav.nutrition" },
  { to: "/add", icon: "search", key: "nav.search" },
  { to: "/trends", icon: "barChart", key: "nav.progress" },
  { to: "/settings", icon: "settings", key: "nav.settings" },
];

function initials(profile, user) {
  const name = (profile?.display_name || user?.email || "?").trim();
  return name.charAt(0);
}

function Sidebar({ collapsed, onToggle }) {
  const { t } = useT();
  const { user, profile } = useAuth();

  return (
    <aside className={`sidebar${collapsed ? " collapsed" : ""}`} aria-label={t("nav.main")}>
      <div className="sidebar-brand">
        <NavLink to="/" className="brand" aria-label="MacroMate" end>
          <Logo size={30} />
          <span className="brand-name">MacroMate</span>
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
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="nav-item"
            aria-label={t(item.key)}
            title={collapsed ? t(item.key) : undefined}
          >
            <Icon name={item.icon} size={20} />
            <span className="nav-label">{t(item.key)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <ThemeToggle className="icon-btn sidebar-theme" />
        <NavLink
          to="/settings"
          className="profile-chip"
          aria-label={`${t("nav.profile")}: ${profile?.display_name || user?.email || ""}`}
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
      <NavLink to="/" className="brand" aria-label="MacroMate">
        <Logo size={28} />
        <span className="brand-name">MacroMate</span>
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
  const navigate = useNavigate();
  const items = [
    { to: "/", icon: "home", key: "nav.home", end: true },
    { to: "/diary", icon: "book", key: "nav.diaryShort" },
    null,
    { to: "/trends", icon: "barChart", key: "nav.progress" },
    { to: "/settings", icon: "user", key: "nav.profile" },
  ];
  return (
    <nav className="tabbar" aria-label={t("nav.main")}>
      {items.map((item, i) =>
        item ? (
          <NavLink key={item.to} to={item.to} end={item.end} className="tab-item">
            <Icon name={item.icon} size={22} />
            <span>{t(item.key)}</span>
          </NavLink>
        ) : (
          <button
            key={i}
            type="button"
            className="tab-add"
            onClick={() => navigate("/add")}
            aria-label={t("nav.addFood")}
          >
            <span className="tab-add-circle">
              <Icon name="plus" size={26} strokeWidth={2.25} />
            </span>
            <span>{t("nav.add")}</span>
          </button>
        )
      )}
    </nav>
  );
}

export default function AppShell({ children }) {
  const location = useLocation();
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
    <div className={`shell${collapsed ? " is-collapsed" : ""}`}>
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <TopBar />
      <main className="content" id="main">
        <div className="content-inner">{children}</div>
      </main>
      <TabBar />
    </div>
  );
}

