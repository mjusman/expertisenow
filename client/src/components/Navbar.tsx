import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger, 
  DropdownMenuSeparator 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Video, Calendar, User, LogOut, ShieldCheck, Sparkles, Compass } from "lucide-react";
import { trpc } from "@/lib/trpc";
import NotificationBell from "@/components/NotificationBell";

export default function Navbar() {
  const { user, isAuthenticated, isExpert, logout } = useAuth();
  const [location, setLocation] = useLocation();

  // Check if user has an expert profile
  const { data: myExpert } = trpc.expertisenow.getMyExpertProfile.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 transition-all">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group cursor-pointer">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-bold bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-800 bg-clip-text text-transparent tracking-tight">
              ExpertiseNow
            </span>
            <span className="block text-[10px] font-medium text-indigo-600 uppercase tracking-widest">
              Micro-Consulting
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-8">
          <Link href="/experts" className={`text-sm font-medium transition-colors hover:text-indigo-600 ${location === '/experts' ? 'text-indigo-600 font-semibold' : 'text-slate-600'}`}>
            Explore Experts
          </Link>
          <Link href="/dashboard" className={`text-sm font-medium transition-colors hover:text-indigo-600 ${location === '/dashboard' ? 'text-indigo-600 font-semibold' : 'text-slate-600'}`}>
            My Dashboard
          </Link>
          {(isExpert || myExpert) && (
            <Link href="/expert-dashboard" className={`text-sm font-medium transition-colors text-indigo-600 flex items-center gap-1.5 ${location === '/expert-dashboard' ? 'font-bold' : ''}`}>
              <Sparkles className="w-4 h-4" />
              Expert Console
            </Link>
          )}
        </nav>

        {/* Auth / Profile Actions */}
        <div className="flex items-center gap-4">
          {isAuthenticated && <NotificationBell />}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-11 rounded-full pl-2 pr-4 hover:bg-slate-100 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500">
                    <Avatar className="h-8 w-8 mr-2 border border-slate-200">
                      <AvatarImage src={user.avatar || undefined} />
                      <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold">
                        {user.name?.[0] || user.email?.[0] || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-left hidden sm:block">
                      <div className="text-xs font-semibold text-slate-800 truncate max-w-[100px]">
                        {user.name || "User"}
                      </div>
                      <div className="text-[10px] text-indigo-600 font-medium capitalize">
                        {isExpert || myExpert ? "Expert" : "Client"}
                      </div>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 p-2 rounded-2xl shadow-xl border-slate-100" align="end">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>
                  <DropdownMenuItem onClick={() => setLocation("/dashboard")} className="rounded-xl cursor-pointer py-2">
                    <Calendar className="w-4 h-4 mr-2 text-indigo-600" />
                    <span>My Bookings</span>
                  </DropdownMenuItem>
                  {isExpert || myExpert ? (
                    <DropdownMenuItem onClick={() => setLocation("/expert-dashboard")} className="rounded-xl cursor-pointer py-2">
                      <Sparkles className="w-4 h-4 mr-2 text-violet-600" />
                      <span>Expert Earnings & Availability</span>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => setLocation("/expert-dashboard")} className="rounded-xl cursor-pointer py-2">
                      <ShieldCheck className="w-4 h-4 mr-2 text-emerald-600" />
                      <span>Become an Expert</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator className="my-1 bg-slate-100" />
                  <DropdownMenuItem onClick={() => logout()} className="rounded-xl cursor-pointer py-2 text-rose-600 focus:text-rose-600">
                    <LogOut className="w-4 h-4 mr-2" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="flex items-center gap-3">
<Button
                variant="ghost"
                onClick={() => setLocation(LOGIN_PATH)}
                className="text-sm font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-50 rounded-xl px-4 h-11"
              >
                Sign In
              </Button>
              <Button
                onClick={() => setLocation(LOGIN_PATH)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl px-5 h-11 shadow-lg shadow-indigo-500/25 transition-all"
              >
                Get Started
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
