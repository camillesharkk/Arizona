"use client";

import { brandAssets, brandTagline, publicBrand } from "@/lib/brand";

import { ACCOUNT_PROFILE_CHANGED, ACCOUNT_SESSION_STORAGE_KEY, fetchAccount, invalidateAccountRead, notifyAccountSessionChanged } from "@/lib/client-account";
import { syncGuestProgress } from "@/lib/ca-sync";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { HeaderAccessFeedback } from "@/components/LoadingFeedback";
import { resetAnalyticsUser, syncAnalyticsIdentity } from "@/lib/analytics";
import { paths } from "@/lib/paths";
import { canadaDroneExam, isCanadaDronePath, notaryHomePath } from "@/lib/learning-projects";
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";
import { packNavigationFor } from "@/lib/prep-navigation";
import { useResolvedState } from "@/components/SavedState";
import type { LiveCode } from "@/lib/site-state";
import { useSetMemberCopy } from "@/components/MemberCopy";
import { AccountMenu, accountTier, type HeaderUser } from "@/components/AccountMenu";
import { SiteAnnouncementDialog } from "@/components/SiteAnnouncements";
import { openQuestionUpdates } from "@/lib/open-question-updates";
import { StudyWorkspace, canadaWorkspaceSharedHref, usesStudyWorkspace } from "@/components/StudyWorkspace";

type AuthStatus = "loading" | "signed-in" | "signed-out" | "error";

function BrandMark({ size, lazy = false }: { size: 26 | 36; lazy?: boolean }) {
  return (
    <img
      className="logo-mark"
      src={brandAssets.mark}
      srcSet={`${brandAssets.mark} 1x, ${brandAssets.mark2x} 2x`}
      width={size}
      height={size}
      alt=""
      loading={lazy ? "lazy" : undefined}
    />
  );
}

function active(pathname: string, href: string) {
  if (href === "/arizona-notary-exam/" || href === "/arizona/" || href === "/california/" || href === "/hawaii/") {
    return pathname === href || pathname === "/arizona" || pathname === "/arizona/" || pathname === "/california" || pathname === "/california/" || pathname === "/hawaii" || pathname === "/hawaii/";
  }
  return pathname === href || pathname.startsWith(href);
}

function navFor(state: LiveCode | null) {
  const source = packNavigationFor(state)?.paths || (state === "CA" ? caPaths : state === "HI" ? hiPaths : null);
  if (!source) return paths;
  return {
    ...paths,
    home: source.home,
    practice: source.practice,
    study: source.study,
    studyCards: source.studyCards,
    mistakes: source.mistakes,
    daily: source.daily,
    resources: source.resources,
    laws: source.laws,
    become: source.become,
    pricing: source.pricing,
    examPrep: source.examGuide,
    passingScore: source.passingScore,
    guidesIndex: source.examGuide,
    flashcards: source.studyCards,
  };
}

function isCanadaWorkspace(pathname: string, project: string | null) {
  return isCanadaDronePath(pathname) || (project === canadaDroneExam.id && /^\/(?:account|contact)(?:\/|$)/.test(pathname));
}

export function SiteHeader({ savedState, indianaPreview = false, initialCollapsed = false }: { savedState: LiveCode | null; indianaPreview?: boolean; initialCollapsed?: boolean }) {
  const pathname = usePathname() || "";
  const params = useSearchParams();
  const project = isCanadaWorkspace(pathname, params.get("project")) ? canadaDroneExam : undefined;
  const resolvedState = useResolvedState(savedState);
  const state = project ? null : resolvedState;
  const nav = navFor(state);
  const [openMore, setOpenMore] = useState(false);
  const [announcementPath, setAnnouncementPath] = useState<string | null>(null);
  const morePanelId = useId();
  const moreButton = useRef<HTMLButtonElement>(null);
  const setMemberCopy = useSetMemberCopy();
  const [me, setMe] = useState<(HeaderUser & { id: string }) | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [returnTo, setReturnTo] = useState(pathname);
  const [profileVersion, setProfileVersion] = useState(0);
  const syncOwner = useRef<string | null>(null);
  const logoutBusy = useRef(false);

  function retryAccount() {
    invalidateAccountRead();
    setAuthStatus("loading");
    setProfileVersion(version => version + 1);
  }

  useEffect(() => {
    const refresh = () => {
      setMe(null);
      setMemberCopy(false);
      setAuthStatus("loading");
      setProfileVersion(version => version + 1);
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { invalidateAccountRead(); refresh(); }
    };
    window.addEventListener(ACCOUNT_PROFILE_CHANGED, refresh);
    const sessionChanged = (event: StorageEvent) => {
      if (event.key === ACCOUNT_SESSION_STORAGE_KEY) { invalidateAccountRead(); location.reload(); }
    };
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", sessionChanged);
    return () => {
      window.removeEventListener(ACCOUNT_PROFILE_CHANGED, refresh);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", sessionChanged);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const request = window.setTimeout(() => {
      fetchAccount()
        .then((response) => {
          if (!response.ok) throw new Error("Could not load account");
          return response.json();
        })
        .then((d) => {
          if (cancelled) return;
          if (d.user) {
            if (syncOwner.current !== d.user.id) {
              syncOwner.current = d.user.id;
              void syncGuestProgress(d.user.id);
            }
            void syncAnalyticsIdentity({ id: d.user.id, plan: d.user.plan });
            setMe(d.user);
            setAuthStatus("signed-in");
          } else {
            syncOwner.current = null;
            void syncAnalyticsIdentity(null);
            setMe(null);
            setMemberCopy(false);
            setAuthStatus("signed-out");
          }
        })
        .catch(() => {
          if (cancelled) return;
          setMe(null);
          setMemberCopy(false);
          setAuthStatus("error");
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(request);
    };
  }, [profileVersion, setMemberCopy]);

  useEffect(() => {
    setOpenMore(false);
    setAnnouncementPath(null);
  }, [pathname]);
  useEffect(() => setReturnTo(`${pathname}${window.location.search}`), [pathname]);
  useEffect(() => { setMemberCopy(!project && !!me && accountTier(me) !== "starter"); }, [me, project, setMemberCopy]);
  useEffect(() => {
    if (state && state !== "AZ") document.documentElement.dataset.state = state;
    else delete document.documentElement.dataset.state;
  }, [state]);
  useEffect(() => {
    if (!openMore) return;
    function close(event: Event) {
      const target = event.target as Node | null;
      if (target && (target as Element).closest?.(".more-menu")) return;
      setOpenMore(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenMore(false);
      if (moreButton.current?.parentElement?.contains(document.activeElement)) moreButton.current.focus();
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMore]);

  async function logout() {
    if (logoutBusy.current) return;
    logoutBusy.current = true;
    try {
      const response = await fetch("/api/auth/logout/", { method: "POST" });
      if (!response.ok) throw new Error("Sign-out not confirmed");
    } catch {
      setMe(null);
      setAuthStatus("error");
      logoutBusy.current = false;
      return;
    }
    notifyAccountSessionChanged();
    void resetAnalyticsUser();
    setMe(null);
    setMemberCopy(false);
    setAuthStatus("signed-out");
    window.location.href = project?.paths.home ?? (state ? nav.home : "/");
  }

  const search = params.toString();
  const next = project ? pathname + (search ? `?${search}` : "") : returnTo;
  const signInHref = `${paths.login}?next=${encodeURIComponent(next)}`;
  const isGlobalHome = pathname === "/";
  const isNationalHome = isGlobalHome || pathname === notaryHomePath;
  const announcement = announcementPath === pathname && (
    <SiteAnnouncementDialog onClose={() => {
      setAnnouncementPath(null);
      moreButton.current?.focus();
    }} />
  );

  if (!isNationalHome && usesStudyWorkspace(pathname)) return <>
    <StudyWorkspace pathname={pathname} state={state} nav={nav} project={project} indianaPreview={indianaPreview}
      initialCollapsed={initialCollapsed} brand={<BrandMark size={36} />} user={me}
      loading={authStatus === "loading"} retryAccount={authStatus === "error" ? retryAccount : undefined} signInHref={signInHref} onLogout={logout}
      onQuestionUpdates={openQuestionUpdates} onAnnouncements={() => setAnnouncementPath(pathname)} />
    {announcement}
  </>;
  const moreMenu = (
    <div className="more-menu">
      <button ref={moreButton} className="more-btn" type="button" aria-expanded={openMore}
        aria-controls={morePanelId} onClick={() => setOpenMore(value => !value)}>
        {isNationalHome ? "What’s More" : "More"}
      </button>
      <ul id={morePanelId} className="more-panel" role="list" hidden={!openMore}>
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => {
            setOpenMore(false);
            moreButton.current?.focus();
            openQuestionUpdates();
          }}>
            Question updates
          </button>
        </li>
        <li>
          <button type="button" aria-haspopup="dialog" onClick={() => {
            setOpenMore(false);
            setAnnouncementPath(pathname);
          }}>
            What’s New
          </button>
        </li>
      </ul>
    </div>
  );

  const header = (
    <header className={`site-header${isNationalHome ? " national-header" : !state && active(pathname, paths.community) ? " community-guest-header" : ""}`}>
      <div className="wrap header-inner">
        <div className="header-left">
          <Link href="/" className="logo" aria-label={`${publicBrand} home`}>
            <BrandMark size={36} />
            <span className="logo-label">{publicBrand}</span>
          </Link>
        </div>
        {isNationalHome ? (
          <nav className="editorial-national-nav" aria-label="Primary">
            <a href="#state-selection">
              {isGlobalHome ? <><span className="editorial-desktop-practice">Practice</span><span className="editorial-mobile-exams">Choose your exam</span></> : "Practice"}
            </a>
            <a href="#community">Community Insights</a>
            <a href="#plans">Pro plans</a>
            <a href="#faq">FAQ</a>
          </nav>
        ) : null}
        <div className="header-right">
          {isNationalHome ? moreMenu : null}
          {isNationalHome ? <a className="editorial-state-link" href="#state-selection">{isGlobalHome ? "Choose your exam" : "Choose your state"}</a> : null}
          {authStatus === "loading" && <HeaderAccessFeedback />}
          {authStatus === "error" && <button className="btn btn-ghost" type="button" onClick={retryAccount}>Retry account access</button>}
          {authStatus === "signed-out" && (
            <Link href={signInHref} prefetch={false} className={`header-signin ${active(pathname, paths.login) ? "active" : ""}`}>
              Sign in
            </Link>
          )}
          {authStatus === "signed-in" && me && <AccountMenu me={me} onLogout={logout} stateCode={state} />}
        </div>
      </div>
    </header>
  );

  return (
    <>
      {header}
      {announcement}
    </>
  );
}

export function SiteFooter({ savedState }: { savedState: LiveCode | null }) {
  const pathname = usePathname() || "";
  const params = useSearchParams();
  const projectPaths = isCanadaWorkspace(pathname, params.get("project")) ? canadaDroneExam.paths : null;
  const state = useResolvedState(savedState);
  const nav = navFor(state);
  return (
    <footer className="footer">
      <div className="wrap footer-bar">
        <div>
          <p className="footer-brand"><BrandMark size={26} lazy />{publicBrand}</p>
          <small>© {publicBrand} · {brandTagline}</small>
        </div>
        <nav className="footer-links" aria-label="Help and legal">
          {projectPaths ? (
            <>
              <Link prefetch={false} href={projectPaths.practice}>Practice</Link>
              <Link prefetch={false} href={projectPaths.guide}>Study Guide</Link>
              <Link prefetch={false} href={projectPaths.requirements}>Requirements</Link>
              <Link prefetch={false} href={projectPaths.resources}>Official sources</Link>
              <Link prefetch={false} href={projectPaths.review}>Wrong Answers</Link>
            </>
          ) : state ? (
            <>
              <Link prefetch={false} href={nav.practice}>Practice Test</Link>
              <Link prefetch={false} href={nav.study}>Study Guide</Link>
              <Link prefetch={false} href={nav.guidesIndex}>Exam guides</Link>
              <Link prefetch={false} href={nav.passingScore}>Passing score</Link>
              <Link prefetch={false} href={nav.mistakes}>Wrong Answers</Link>
            </>
          ) : (
            <Link prefetch={false} href={notaryHomePath}>U.S. Notary</Link>
          )}
          <Link prefetch={false} href={projectPaths?.community ?? paths.community}>Community Insights</Link>
          <Link prefetch={false} href={paths.privacy}>Privacy</Link>
          <Link prefetch={false} href={`${paths.cookies}#performance-analytics`}>Cookie settings</Link>
          <Link prefetch={false} href={paths.terms}>Terms</Link>
          <Link prefetch={false} href={paths.refund}>Refund Policy</Link>
          <Link prefetch={false} href={paths.affiliate}>Affiliate Disclosure</Link>
          <Link prefetch={false} href={projectPaths ? canadaWorkspaceSharedHref(paths.contact) : paths.contact}>Contact</Link>
        </nav>
      </div>
    </footer>
  );
}

export function OfficialBadge({ verified, reference }: { verified: string; reference: string }) {
  return (
    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
      <span className="badge">Official Source</span>
      <span className="badge badge-warn">Last verified {verified}</span>
      <span className="notice">{reference}</span>
    </div>
  );
}
