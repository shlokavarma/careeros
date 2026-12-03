import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  Compass,
  FileBadge2,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { api, setAuthToken } from './client/api.ts';
import { AgentModule } from './components/AgentModule.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { BuildModule } from './components/BuildModule.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { DiscoverModule } from './components/DiscoverModule.tsx';
import { FloatingAgentDrawer } from './components/FloatingAgentDrawer.tsx';
import { IdentityModule } from './components/IdentityModule.tsx';
import { JobsModule } from './components/JobsModule.tsx';
import { LearnModule } from './components/LearnModule.tsx';
import { OpportunitiesModule } from './components/OpportunitiesModule.tsx';
import { OverviewCommandCenter } from './components/OverviewCommandCenter.tsx';
import { RoadmapModule } from './components/RoadmapModule.tsx';
import type {
  CareerIntelligenceGraphPayload,
  UserRecord,
  WorkspaceTab,
} from './shared/types.ts';

const NAV_ITEMS: {
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'discover', label: '1. Discover', shortLabel: 'Discover', icon: Compass },
  { id: 'roadmap', label: '2. Career Roadmap', shortLabel: 'Career Roadmap', icon: MapIcon },
  { id: 'learn', label: '3. Learn & Upskill', shortLabel: 'Learn & Upskill', icon: BookOpen },
  { id: 'build', label: '4. Build & Showcase', shortLabel: 'Build & Showcase', icon: FolderGit2 },
  { id: 'opportunities', label: '5. Opportunities', shortLabel: 'Opportunities', icon: Calendar },
  { id: 'identity', label: '6. Professional Identity', shortLabel: 'Professional Identity', icon: FileBadge2 },
  { id: 'jobs', label: '7. Internships & Jobs', shortLabel: 'Internships & Jobs', icon: Briefcase },
  { id: 'agent', label: '8. AI Career Agent', shortLabel: 'AI Career Agent', icon: Bot },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [graph, setGraph] = useState<CareerIntelligenceGraphPayload | null>(null);
  const [loadingGraph, setLoadingGraph] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadGraph = useCallback(async () => {
    setLoadingGraph(true);
    try {
      const data = await api.getGraph();
      setGraph(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load workspace.');
    } finally {
      setLoadingGraph(false);
    }
  }, [showToast]);

  const handleAuthenticated = (authedUser: UserRecord) => {
    setUser(authedUser);
    setActiveTab('overview');
    void loadGraph();
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setUser(null);
    setGraph(null);
    setNotificationsOpen(false);
    setAgentDrawerOpen(false);
  };

  const handleResetDemo = async () => {
    try {
      const res = await api.resetDemo();
      setAuthToken(res.token);
      setUser(res.user);
      setGraph(res.graph);
      showToast('Demo sandbox reset to baseline state.');
    } catch {
      showToast('Unable to reset demo sandbox.');
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      const next = await api.markNotificationRead(id);
      setGraph(next);
    } catch {
      // ignore silently
    }
  };

  if (!user) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthGate
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onAuthenticated={handleAuthenticated}
        />
      </MotionConfig>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const unreadCount =
    graph?.notifications.filter((n) => !n.isRead).length ?? 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#060D1A] text-slate-900 dark:text-slate-100 flex">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:text-xs focus:font-semibold"
        >
          Skip to main content
        </a>

        {/* Dark Navy Desktop Sidebar */}
        <aside
          aria-label="Workspace navigation"
          className={`hidden md:flex flex-col bg-[#0B1528] text-slate-100 border-r border-slate-800/80 shrink-0 transition-all duration-150 no-print ${
            sidebarCollapsed ? 'w-[74px]' : 'w-64'
          }`}
        >
          <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="font-display text-sm font-bold tracking-tight text-white truncate">
                  PATHLY AI
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500 ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-white/10 space-y-2">
            <div className="flex items-center gap-2.5 px-2 py-1.5">
              {graph?.profile.avatarUrl ? (
                <img
                  src={graph.profile.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/20"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user.fullName.slice(0, 1).toUpperCase()}
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {user.fullName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {user.isDemo ? 'Demo Student' : user.email}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-300 hover:bg-white/10 hover:text-white rounded-xl whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            className="fixed inset-0 z-50 bg-slate-950/60 md:hidden flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="w-72 bg-[#0B1528] text-white h-full p-4 flex flex-col justify-between border-r border-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <span className="font-display text-base font-bold">PATHLY AI</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-2 rounded-lg text-slate-300 hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="mt-4 space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-slate-300 border-t border-white/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 no-print">
            <div className="px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  <span>PATHLY AI</span>
                  <span className="mx-1.5">/</span>
                  <span className="font-semibold text-[#0B1528] dark:text-white">
                    {currentNav.shortLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Search workspace (Ctrl+K)"
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Search</span>
                  <kbd className="hidden sm:inline font-mono text-[10px] text-slate-400">
                    Ctrl+K
                  </kbd>
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen((v) => !v)}
                    aria-label={`Notifications (${unreadCount} unread)`}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 relative"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600"
                      />
                    )}
                  </button>

                  {notificationsOpen && graph && (
                    <div
                      role="region"
                      aria-label="Notifications"
                      className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 z-40 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Notifications ({unreadCount} unread)</span>
                        <button
                          type="button"
                          onClick={() => setNotificationsOpen(false)}
                          aria-label="Close notifications"
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                        {graph.notifications.slice(0, 6).map((ntf) => (
                          <li key={ntf.id} className="py-2 text-xs space-y-1">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {ntf.title}
                            </div>
                            <div className="text-slate-600 dark:text-slate-400">
                              {ntf.body}
                            </div>
                            <div className="flex items-center gap-3 pt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab(ntf.actionTab);
                                  setNotificationsOpen(false);
                                  if (!ntf.isRead) {
                                    void handleMarkNotificationRead(ntf.id);
                                  }
                                }}
                                className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                              >
                                Open
                              </button>
                              {!ntf.isRead && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkNotificationRead(ntf.id)}
                                  className="text-slate-500 hover:underline"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {darkMode ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {user.isDemo && (
              <div className="px-4 sm:px-8 py-2 bg-slate-100/90 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-700 dark:text-slate-300">
                  <strong>Demo Mode:</strong> Maya Lin · 1st-Year CS Sandbox
                </span>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Demo</span>
                </button>
              </div>
            )}
          </header>

          {/* Workspace Body */}
          <main
            id="main-content"
            className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 pb-24"
          >
            {loadingGraph || !graph ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading career workspace">
                <div className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                  <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                </div>
              </div>
            ) : (
              <>
                {activeTab === 'overview' && (
                  <OverviewCommandCenter
                    graph={graph}
                    onNavigate={setActiveTab}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'discover' && (
                  <DiscoverModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onNavigate={setActiveTab}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'roadmap' && (
                  <RoadmapModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onNavigate={setActiveTab}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'learn' && (
                  <LearnModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'build' && (
                  <BuildModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'opportunities' && (
                  <OpportunitiesModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'identity' && (
                  <IdentityModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onAccountDeleted={handleSignOut}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'jobs' && (
                  <JobsModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'agent' && (
                  <AgentModule
                    graph={graph}
                    onGraphUpdate={setGraph}
                    onToast={showToast}
                  />
                )}
              </>
            )}
          </main>
        </div>

        {graph && (
          <CommandPalette
            open={paletteOpen}
            graph={graph}
            onClose={() => setPaletteOpen(false)}
            onNavigate={setActiveTab}
          />
        )}

        {graph && activeTab !== 'agent' && (
          <FloatingAgentDrawer
            open={agentDrawerOpen}
            graph={graph}
            onOpenChange={setAgentDrawerOpen}
            onGraphUpdate={setGraph}
            onNavigateAgentTab={() => setActiveTab('agent')}
            onToast={showToast}
          />
        )}

        {/* Live Region Toast */}
        <div aria-live="polite" className="fixed bottom-20 right-5 z-50 no-print">
          {toast && (
            <div className="bg-[#0B1528] dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-3 max-w-sm border border-slate-700 dark:border-slate-300">
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
