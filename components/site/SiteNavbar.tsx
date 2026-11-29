"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { BRANCHES } from "../branches/data";
import { MENU, type MenuItem } from "./menu";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { flushSync } from "react-dom";
import { ChevronDown, Moon, Sun, User } from "lucide-react";
import { logOut } from "@/app/actions/auth";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import type { Branch } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { CSSProperties } from "react";
import "./site.css";

type Role = "applicant" | "recruiter" | "super_admin";

/** "staff" is the recruiter and super admin pages: the bar shows the role's own menu instead of the public one. */
export type NavbarVariant = "public" | "staff";

// The role's own sections, shown in the bar on staff pages
const STAFF_MENU: Record<"recruiter" | "super_admin", MenuItem[]> = {
  recruiter: [
    { label: "Intakes", href: "/recruiter/intakes" },
    { label: "Applicants", href: "/recruiter/applicants" },
    { label: "Analytics", href: "/recruiter/analytics" },
  ],
  super_admin: [
    { label: "Metrics", href: "/admin/metrics" },
    { label: "Recruiters", href: "/admin/recruiters" },
    { label: "Intakes", href: "/admin/intakes" },
    { label: "Applicants", href: "/admin/applicants" },
    { label: "Audit log", href: "/admin/audit" },
  ],
};
type Theme = "system" | "light" | "dark";

// Links per role. The first signed-in link becomes the main button.
const ROLES: Record<Role, string[]> = {
  applicant: ["My applications", "Documents", "Notifications", "Profile", "Logout"],
  recruiter: ["Intakes", "Applicants", "Analytics", "Logout"],
  super_admin: ["Metrics", "Recruiters", "Intakes", "Applicants", "Audit log", "Logout"],
};

// Label of the main button when it should differ from the first link (the link keeps its own name in the menu)
const BUTTON_LABELS: Partial<Record<Role, string>> = {
  recruiter: "Recruiter",
  super_admin: "Super Admin",
};

// Where the main button and the menu links go. Recruiter and admin pages are not built yet, so their links use "#".
const DASHBOARD_HREF: Record<Role, string> = {
  applicant: "/applications",
  recruiter: "/recruiter/intakes",
  super_admin: "/admin/metrics",
};

// Staff pages already show the role's sections in the bar; the account menu keeps the way back to the public site
const STAFF_ACCOUNT_LINKS = ["View Public Site", "Logout"];

const LINK_HREF: Record<string, string> = {
  "View Public Site": "/",
  "My applications": "/applications",
  Documents: "/documents",
  Notifications: "/notifications",
  Profile: "/profile",
  Intakes: "/recruiter/intakes",
  Applicants: "/recruiter/applicants",
  Analytics: "/recruiter/analytics",
  Metrics: "/admin/metrics",
  Recruiters: "/admin/recruiters",
  "Audit log": "/admin/audit",
};

const THEME_KEY = "theme";
// Device dark-mode preference and the saved theme, read without a flash or a hydration mismatch
const themeListeners = new Set<() => void>();
const subscribeDevice = (cb: () => void) => {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getDeviceDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
const subscribeSaved = (cb: () => void) => {
  themeListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    themeListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const getSaved = (): Theme => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
};

// Real pages only: "#" placeholders never count as the current page
const isHere = (pathname: string, href: string) => href.startsWith("/") && pathname === href;
const inSection = (pathname: string, href: string) =>
  isHere(pathname, href) ||
  (href !== "/" && href.startsWith("/") && pathname.startsWith(`${href}/`));

function Lbl({ children }: { children: React.ReactNode }) {
  return <span className="nd-lbl">{children}</span>;
}

// The ATM emblem in public/, with its real pixel size so the aspect ratio is kept
const ATM_EMBLEM = { src: "/ATM_Logo.png", width: 250, height: 257 };

// The recruiter's button takes their branch colour, the same colours as the branch cards
const BRANCH_SLUG: Record<Branch, string> = { ARMY: "army", NAVY: "navy", AIR_FORCE: "air-force" };

export function SiteNavbar({
  role,
  branch = null,
  email = null,
  name = null,
  variant = "public",
}: {
  role: Role | null;
  branch?: Branch | null;
  /** Shown in the account menu on staff pages. */
  email?: string | null;
  /** A recruiter's full name, shown above the email on staff pages. */
  name?: string | null;
  variant?: NavbarVariant;
}) {
  const staffRole =
    variant === "staff" && (role === "recruiter" || role === "super_admin") ? role : null;
  // While the session loads on a staff page: only the logo and the theme, so the public menu never flashes
  const bare = variant === "staff" && role === null;
  const menu: MenuItem[] = staffRole ? STAFF_MENU[staffRole] : bare ? [] : MENU;
  const homeHref = staffRole ? DASHBOARD_HREF[staffRole] : "/";
  const branchInfo =
    role === "recruiter" && branch
      ? BRANCHES.find((b) => b.slug === BRANCH_SLUG[branch])
      : undefined;
  // Beside the account details on staff pages: the recruiter's branch emblem, or the ATM emblem for the super admin
  const staffEmblem =
    variant !== "staff"
      ? undefined
      : role === "super_admin"
        ? ATM_EMBLEM
        : role === "recruiter"
          ? branchInfo?.logo
          : undefined;
  const buttonStyle = branchInfo
    ? ({ "--accent": branchInfo.accent, "--on-accent": branchInfo.onAccent } as CSSProperties)
    : undefined;
  const pathname = usePathname();
  const { confirm } = useFeedback();
  const [, startLogout] = useTransition();
  // Asks first, so a stray click on the menu does not end the session
  const confirmLogout = async () => {
    const confirmed = await confirm({
      title: messages.logout.title,
      description: messages.logout.description,
      confirmLabel: messages.logout.confirm,
      icon: "help",
    });
    if (confirmed) startLogout(() => logOut());
  };
  const theme = useSyncExternalStore(subscribeSaved, getSaved, () => "system" as Theme);
  const deviceDark = useSyncExternalStore(subscribeDevice, getDeviceDark, () => false);
  const [openTab, setOpenTab] = useState<number | null>(null);
  // Left edge of the open tab's label, so its links line up under the tab rather than in a fixed column
  const [panelX, setPanelX] = useState(0);
  const openPanel = (i: number, li: HTMLElement) => {
    const label = li.querySelector(".nd-lbl");
    setPanelX(label ? label.getBoundingClientRect().left : 0);
    setOpenTab(i);
  };
  const [acctOpen, setAcctOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSub, setMobileSub] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const acctRef = useRef<HTMLDivElement>(null);
  const acctBtnRef = useRef<HTMLButtonElement>(null);
  const toggleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastY = useRef(0);
  // Read inside the scroll handler so it never goes stale
  const keepVisible = useRef(false);
  useEffect(() => {
    keepVisible.current = mobileOpen;
  }, [mobileOpen]);

  const links = role ? ROLES[role] : [];
  // A staff role's own sections first: recruiters and the super admin both have an "Applicants" page
  const linkHref = (l: string) =>
    (role === "recruiter" || role === "super_admin"
      ? STAFF_MENU[role].find((item) => item.label === l)?.href
      : undefined) ??
    LINK_HREF[l] ??
    (l === "Dashboard" && role ? DASHBOARD_HREF[role] : "#");
  const mode = theme === "system" ? (deviceDark ? "dark" : "light") : theme;

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = mode === "dark" ? "light" : "dark";
    const apply = () => {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      document.documentElement.dataset.theme = next;
      // flushSync so the icon swap lands in the same snapshot as the new colours
      flushSync(() => themeListeners.forEach((cb) => cb()));
    };
    // Plays even with reduced motion on (owner's choice): a single short reveal the user triggers themselves
    if (!document.startViewTransition) {
      apply();
      return;
    }
    // The new theme grows as a circle from the button until it covers the farthest corner
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
      );
    });
  };

  const closeAcct = useCallback((refocus: boolean) => {
    setAcctOpen((was) => {
      if (was && refocus) acctBtnRef.current?.focus();
      return false;
    });
  }, []);

  // Escape closes menus; outside click closes the account menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenTab((open) => {
        if (open !== null) {
          const li = toggleRefs.current[open]?.closest("li");
          if (li?.contains(document.activeElement)) toggleRefs.current[open]?.focus();
        }
        return null;
      });
      closeAcct(true);
    };
    const onClick = (e: MouseEvent) => {
      if (!acctRef.current?.contains(e.target as Node)) setAcctOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [closeAcct]);

  // Hide on scroll down, show on scroll up (never while focus is inside or the drawer is open)
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY.current) < 6) return;
      const keep = keepVisible.current || headerRef.current?.contains(document.activeElement);
      if (y > lastY.current && y > 120 && !keep) {
        setHidden(true);
        setOpenTab(null);
        setAcctOpen(false);
      } else if (y < lastY.current) {
        setHidden(false);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        ref={headerRef}
        className="nd-header fixed inset-x-0 top-0 z-50"
        data-hidden={hidden || undefined}
        style={{ fontFamily: "var(--font-rajdhani), sans-serif" }}
      >
        <div className="relative z-50 border-b border-(--line) bg-(--bg)">
          <div className="flex h-16 xl:h-[88px]">
            <Link
              href={homeHref}
              className="flex flex-1 items-center pl-4 pr-3 text-xl font-bold uppercase tracking-wider sm:pl-6 lg:flex-none lg:border-r lg:border-(--line) lg:px-8"
            >
              ATM<span className="text-(--accent)">JOIN</span>
            </Link>

            <nav aria-label="Main" className="hidden lg:block">
              <ul
                className="flex h-full"
                onPointerLeave={(e) => e.pointerType === "mouse" && setOpenTab(null)}
              >
                {menu.map((m, i) => {
                  const active = openTab === i;
                  const current = inSection(pathname, m.href);
                  return (
                    <li
                      key={m.label}
                      className={`nd-tab-item${m.sub ? " nd-has-sub" : ""}${active ? " is-active" : ""}`}
                      data-current={current || undefined}
                      // Hover is for mouse only; touch and keyboard use the chevron button.
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "mouse") return;
                        if (m.sub) openPanel(i, e.currentTarget);
                        else setOpenTab(null);
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget))
                          setOpenTab((o) => (o === i ? null : o));
                      }}
                    >
                      <a
                        className="nd-tab-link"
                        href={m.href}
                        aria-current={isHere(pathname, m.href) ? "page" : undefined}
                      >
                        <Lbl>{m.label}</Lbl>
                      </a>
                      {m.sub && (
                        <>
                          <button
                            ref={(el) => {
                              toggleRefs.current[i] = el;
                            }}
                            type="button"
                            className="nd-tab-toggle"
                            aria-expanded={active}
                            aria-controls={`nd-panel-${i}`}
                            aria-label={`${m.label} submenu`}
                            onClick={(e) => {
                              const li = e.currentTarget.closest("li");
                              if (active || !li) setOpenTab(null);
                              else openPanel(i, li);
                            }}
                          >
                            <ChevronDown size={16} aria-hidden />
                          </button>
                          <div id={`nd-panel-${i}`} className="nd-panel">
                            <div
                              className="py-10 pr-8"
                              style={{ paddingLeft: `min(${panelX}px, calc(100% - 18rem))` }}
                            >
                              <div>
                                <ul className="space-y-2">
                                  <li>
                                    <a
                                      className="nd-sub"
                                      href={m.href}
                                      aria-current={isHere(pathname, m.href) ? "page" : undefined}
                                    >
                                      {`All ${m.label}`}
                                    </a>
                                  </li>
                                  {m.sub.map((s) => (
                                    <li key={s.label}>
                                      <a
                                        className="nd-sub"
                                        href={s.href}
                                        aria-current={isHere(pathname, s.href) ? "page" : undefined}
                                      >
                                        {s.label}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="ml-auto flex items-stretch border-l border-(--line)">
              <button
                type="button"
                className="nd-icon-btn"
                onClick={toggleTheme}
                title="Toggle theme"
                aria-label={`Theme: ${mode}. Switch to ${mode === "dark" ? "light" : "dark"}.`}
              >
                {mode === "dark" ? (
                  <Moon data-mode="dark" size={22} aria-hidden />
                ) : (
                  <Sun data-mode="light" size={22} aria-hidden />
                )}
              </button>

              {bare ? null : staffRole ? (
                <div ref={acctRef} className="relative flex self-stretch">
                  <button
                    ref={acctBtnRef}
                    type="button"
                    className="nd-icon-btn"
                    aria-expanded={acctOpen}
                    aria-controls="nd-acct-menu"
                    aria-label="Account menu"
                    onClick={() => setAcctOpen((o) => !o)}
                  >
                    <User size={22} aria-hidden />
                  </button>
                  <div id="nd-acct-menu" className="nd-acct-menu" hidden={!acctOpen}>
                    {/* Who is signed in, and for a recruiter which branch they work on */}
                    <div className="flex min-w-80 items-center gap-3 border-b border-(--line) px-4 py-3 normal-case tracking-normal">
                      {/* Decorative: the line beside it names the branch or role */}
                      {staffEmblem && (
                        <Image
                          src={staffEmblem.src}
                          alt=""
                          width={staffEmblem.width}
                          height={staffEmblem.height}
                          className="h-10 w-auto shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        {name && <p className="font-semibold [overflow-wrap:anywhere]">{name}</p>}
                        {email && (
                          <p
                            className={`text-sm [overflow-wrap:anywhere] ${name ? "text-(--muted)" : "font-semibold"}`}
                          >
                            {email}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-(--muted)">
                          {staffRole === "recruiter" && branch
                            ? `${BUTTON_LABELS.recruiter} · ${messages.admin.branch[branch]}`
                            : BUTTON_LABELS[staffRole]}
                        </p>
                      </div>
                    </div>
                    <ul>
                      {STAFF_ACCOUNT_LINKS.map((l) => (
                        <li key={l}>
                          {l === "Logout" ? (
                            <button
                              type="button"
                              className="nd-logout w-full text-left"
                              onClick={confirmLogout}
                            >
                              {l}
                            </button>
                          ) : (
                            <a href={linkHref(l)}>{l}</a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : links.length ? (
                <>
                  <div ref={acctRef} className="relative flex self-stretch">
                    <button
                      ref={acctBtnRef}
                      type="button"
                      className="nd-icon-btn"
                      aria-expanded={acctOpen}
                      aria-controls="nd-acct-menu"
                      aria-label="Account menu"
                      onClick={() => setAcctOpen((o) => !o)}
                    >
                      <User size={22} aria-hidden />
                    </button>
                    <ul id="nd-acct-menu" className="nd-acct-menu" hidden={!acctOpen}>
                      {links.map((l) => (
                        <li key={l}>
                          {l === "Logout" ? (
                            <button type="button" className="nd-logout" onClick={confirmLogout}>
                              {l}
                            </button>
                          ) : (
                            <a href={linkHref(l)}>{l}</a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center pl-3 pr-2 sm:pl-5 sm:pr-4 xl:pl-8 xl:pr-6">
                    <a
                      className="nd-btn-wipe nd-btn-solid"
                      style={buttonStyle}
                      href={role ? DASHBOARD_HREF[role] : "#"}
                    >
                      <span>{(role && BUTTON_LABELS[role]) ?? links[0]}</span>
                    </a>
                  </div>
                </>
              ) : (
                // On the login and signup pages, link only to the other one: a button to the page you are on does nothing
                <>
                  {pathname !== "/login" && pathname !== "/signup" && (
                    <a
                      href="/login"
                      className="nd-icon-btn"
                      aria-label="Profile (log in)"
                      title="Profile"
                    >
                      <User size={22} aria-hidden />
                    </a>
                  )}
                  <div className="flex items-center pl-3 pr-2 sm:pl-5 sm:pr-4 xl:pl-8 xl:pr-6">
                    {pathname === "/signup" ? (
                      <a className="nd-btn-wipe nd-btn-solid" href="/login">
                        <span>{messages.auth.loginButton}</span>
                      </a>
                    ) : (
                      <a className="nd-btn-wipe nd-btn-solid" href="/signup">
                        <span>Apply Now</span>
                      </a>
                    )}
                  </div>
                </>
              )}

              {!bare && (
                <button
                  type="button"
                  className="nd-burger flex w-14 items-center justify-center border-l border-(--line) sm:w-16 lg:hidden"
                  aria-label="Menu"
                  aria-expanded={mobileOpen}
                  aria-controls="nd-mobile"
                  onClick={() => setMobileOpen((o) => !o)}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path className="nd-bar-top" d="M4 7h16" />
                    <path className="nd-bar-mid" d="M4 12h16" />
                    <path className="nd-bar-bot" d="M4 17h16" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div
            id="nd-mobile"
            hidden={!mobileOpen}
            className="nd-mobile max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-(--line) bg-(--bg) lg:hidden"
          >
            <ul className="divide-y divide-(--line) text-sm font-semibold uppercase tracking-wide">
              {menu.map((m, i) =>
                m.sub ? (
                  <li key={m.label}>
                    <details open={mobileSub === i}>
                      <summary
                        data-current={inSection(pathname, m.href) || undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          setMobileSub(mobileSub === i ? null : i);
                        }}
                      >
                        <Lbl>{m.label}</Lbl>
                        <ChevronDown
                          size={16}
                          aria-hidden
                          className="transition-transform duration-300"
                        />
                      </summary>
                      <ul className="nd-msub">
                        <li>
                          <a
                            href={m.href}
                            aria-current={isHere(pathname, m.href) ? "page" : undefined}
                          >
                            <Lbl>{`All ${m.label}`}</Lbl>
                          </a>
                        </li>
                        {m.sub.map((s) => (
                          <li key={s.label}>
                            <a
                              href={s.href}
                              aria-current={isHere(pathname, s.href) ? "page" : undefined}
                            >
                              <Lbl>{s.label}</Lbl>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ) : (
                  <li key={m.label}>
                    <a
                      className="nd-mlink"
                      href={m.href}
                      aria-current={isHere(pathname, m.href) ? "page" : undefined}
                      data-current={inSection(pathname, m.href) || undefined}
                    >
                      <Lbl>{m.label}</Lbl>
                    </a>
                  </li>
                ),
              )}
              {(staffRole ? STAFF_ACCOUNT_LINKS : links).map((l) => (
                <li key={l}>
                  {l === "Logout" ? (
                    <button
                      type="button"
                      className="nd-mlink nd-logout w-full text-left"
                      onClick={confirmLogout}
                    >
                      <Lbl>{l}</Lbl>
                    </button>
                  ) : (
                    <a className="nd-mlink" href={linkHref(l)}>
                      <Lbl>{l}</Lbl>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div
          data-open={openTab !== null}
          className="nd-mask fixed inset-0 top-16 z-30 hidden xl:top-[88px] lg:block"
          onClick={() => setOpenTab(null)}
        />
      </header>
      <div className="h-16 xl:h-[88px]" />
    </>
  );
}
