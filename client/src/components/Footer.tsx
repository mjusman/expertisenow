import React from "react";
import { Link } from "wouter";
import { Video, ShieldCheck, Zap, Lock } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 py-16 border-t border-slate-900">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
                <Video className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">ExpertiseNow</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Connecting domain experts with clients seeking immediate, bite-sized 15-to-30-minute paid virtual consultations.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">Explore</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/experts" className="hover:text-white transition-colors">Tax & Finance</Link></li>
              <li><Link href="/experts" className="hover:text-white transition-colors">Software Architecture</Link></li>
              <li><Link href="/experts" className="hover:text-white transition-colors">Legal Counsel</Link></li>
              <li><Link href="/experts" className="hover:text-white transition-colors">Fitness & Longevity</Link></li>
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Client Dashboard</Link></li>
              <li><Link href="/expert-dashboard" className="hover:text-white transition-colors">Expert Console</Link></li>
              <li><Link href="/experts" className="hover:text-white transition-colors">Directory</Link></li>
              <li><span className="text-slate-600 cursor-not-allowed">Stripe Secure Pay</span></li>
            </ul>
          </div>

          {/* Security & Trust */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">Trust & Security</h4>
            <div className="space-y-3 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Verified Expert Credentials</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Instant 15-30 Min Sessions</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-indigo-400" />
                <span>Encrypted WebRTC Video</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} ExpertiseNow Inc. All rights reserved.</p>
          <div className="flex items-center gap-6 mt-4 sm:mt-0">
            <span className="hover:text-slate-400 transition-colors cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-400 transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-400 transition-colors cursor-pointer">Support</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
