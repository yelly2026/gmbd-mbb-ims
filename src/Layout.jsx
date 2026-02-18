import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from './utils';
import { supabase } from '@/lib/supabaseClient';
import {
  LayoutDashboard,
  FlaskConical,
  Package,
  FileText,
  BarChart3,
  Users,
  Settings,
  Info,
  LogOut,
  Menu,
  X,
  ChevronDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Toaster } from 'sonner';
import GlobalSearch from '@/components/layout/GlobalSearch';

const publicPages = ['StudentUse', 'Login', 'set-password'];
const bypassAuth = import.meta.env.VITE_BYPASS_AUTH === 'true';

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    checkAuth();
  }, [currentPageName]);

  const checkAuth = async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      const currentUser = data?.session?.user ?? null;

      if (currentUser) {
        setUser(currentUser);

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, role, is_active, avatar_url')
          .eq('id', currentUser.id)
          .maybeSingle();

        if (profileError) {
          console.error('Profile load error:', profileError);
          setUserProfile({
            full_name:
              currentUser.user_metadata?.full_name ||
              currentUser.email?.split('@')[0] ||
              'User',
            role: 'admin',
            avatar_url: null,
          });
        } else if (profile) {
          setUserProfile(profile);
        } else {
          setUserProfile({
            full_name:
              currentUser.user_metadata?.full_name ||
              currentUser.email?.split('@')[0] ||
              'User',
            role: 'admin',
            avatar_url: null,
          });
        }
      } else if (!publicPages.includes(currentPageName)) {
        const from = encodeURIComponent(window.location.href);
        window.location.href = `${createPageUrl('Login')}?from_url=${from}`;
        return;
      }
    } catch (error) {
      if (!publicPages.includes(currentPageName)) {
        const from = encodeURIComponent(window.location.href);
        window.location.href = `${createPageUrl('Login')}?from_url=${from}`;
        return;
      }
    }
    setIsLoading(false);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    await supabase.auth.signOut();
    window.location.href = createPageUrl('Login');
  };

  if (publicPages.includes(currentPageName)) {
    return (
      <>
        <Toaster position="top-right" richColors />
        {children}
      </>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  const navigation = [
    { name: 'Dashboard', page: 'Dashboard', icon: LayoutDashboard },
    { name: 'Chemicals', page: 'Chemicals', icon: FlaskConical },
    { name: 'Consumables', page: 'Consumables', icon: Package },
    { name: 'Usage Logs', page: 'UsageLogs', icon: FileText },
    { name: 'Reports', page: 'Reports', icon: BarChart3 },
  ];

  if (userProfile?.role === 'super_admin') {
    navigation.push({ name: 'Admin Management', page: 'AdminManagement', icon: Users });
  }

  navigation.push({ name: 'Settings', page: 'Settings', icon: Settings });
  navigation.push({ name: 'About', page: 'About', icon: Info });

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const showGlobalSearch = currentPageName === 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50">
      {isLoggingOut && (
        <div className="fixed inset-0 z-[100] bg-slate-950/40 backdrop-blur-sm flex items-center justify-center">
          <div className="relative w-24 h-24">
            <div className="absolute inset-0 rounded-full border-4 border-slate-200/30" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-400 border-r-indigo-500 animate-spin" />
            <div className="absolute inset-3 rounded-full border-4 border-transparent border-b-cyan-400 border-l-blue-500 animate-spin [animation-direction:reverse] [animation-duration:1.1s]" />
          </div>
        </div>
      )}
      <Toaster position="top-right" richColors />
      
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 z-50 h-full w-64 bg-slate-900
        transform transition-transform duration-300 ease-out
        lg:translate-x-0 shadow-xl
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <img src="/logo.png" alt="System Logo" className="w-7 h-7 object-contain" />
            </div>
            <div>
              <h1 className="font-bold text-white">GMBD MBB</h1>
              <p className="text-xs text-slate-400">Lab Inventory</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto lg:hidden text-slate-400 hover:text-white hover:bg-slate-800"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
            {navigation.map((item) => {
              const isActive = currentPageName === item.page;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium
                    transition-all duration-200
                    ${isActive 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }
                  `}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? 'text-white' : ''}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-slate-800/50">
              <Avatar className="w-9 h-9 ring-2 ring-slate-700">
                {userProfile?.avatar_url && (
                  <AvatarImage src={userProfile.avatar_url} alt="Profile" className="object-cover" />
                )}
                <AvatarFallback className="bg-blue-600 text-white text-sm font-medium">
                  {getInitials(userProfile?.full_name || user?.user_metadata?.full_name || user?.email)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {userProfile?.full_name || user?.user_metadata?.full_name || user?.email || 'User'}
                </p>
                <p className="text-xs text-slate-400 capitalize">
                  {userProfile?.role?.replace('_', ' ') || 'Admin'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between px-4 lg:px-8 h-16">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>

            {showGlobalSearch ? (
              <div className="flex-1 max-w-xl mx-4">
                <GlobalSearch />
              </div>
            ) : (
              <div className="flex-1" />
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 px-2">
                  <Avatar className="w-8 h-8">
                    {userProfile?.avatar_url && (
                      <AvatarImage src={userProfile.avatar_url} alt="Profile" className="object-cover" />
                    )}
                    <AvatarFallback className="bg-blue-600 text-white text-xs">
                      {getInitials(userProfile?.full_name || user?.user_metadata?.full_name || user?.email)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:block text-sm font-medium">
                    {userProfile?.full_name || user?.user_metadata?.full_name || user?.email || 'User'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 text-sm">
                  <p className="font-medium">{userProfile?.full_name || user?.user_metadata?.full_name || user?.email || 'User'}</p>
                  <p className="text-xs text-slate-500 capitalize">{userProfile?.role?.replace('_', ' ') || 'Admin'}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to={createPageUrl('Settings')} className="cursor-pointer">Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}






