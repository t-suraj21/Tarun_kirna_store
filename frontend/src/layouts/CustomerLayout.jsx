import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ShoppingBasket,
  Menu,
  X,
  Phone,
  MapPin,
  Clock,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function CustomerLayout() {
  const { settings } = useSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-green-50 text-green-700'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const whatsappHref = `https://wa.me/${(settings.shopWhatsApp || '').replace(/\D/g, '')}`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600 text-white shadow-sm">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display block text-lg font-extrabold leading-tight text-slate-900">
                {settings.shopName}
              </span>
              <span className="block text-xs font-medium text-green-700">
                Fresh Groceries &amp; Kirana
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/order" className={navLinkClass}>
              Place Order
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              Track Order
            </NavLink>
            <Link
              to="/admin/login"
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Shopkeeper Login
            </Link>
            <Link
              to="/order"
              className="ml-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
            >
              Order Now
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1.5">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Home
              </NavLink>
              <NavLink
                to="/order"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Place Order
              </NavLink>
              <NavLink
                to="/track"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Track Order
              </NavLink>
              <Link
                to="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Shopkeeper Login
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600 text-white">
                  <ShoppingBasket className="h-4 w-4" />
                </div>
                <span className="font-display text-base font-bold text-slate-900">
                  {settings.shopName}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Your trusted neighbourhood kirana store. Write your grocery list
                directly, choose Store Pickup or Home Delivery, and get instant
                WhatsApp updates when your order is packed.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Store Information
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  <span>{settings.shopAddress}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-green-600" />
                  <a href={`tel:${settings.shopPhone}`} className="hover:text-green-700">
                    {settings.shopPhone}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-green-600" />
                  <span>{settings.storeHours}</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Quick Links &amp; Support
              </h3>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <Link to="/order" className="text-slate-600 hover:text-green-700">
                  Place Grocery Order
                </Link>
                <Link to="/track" className="text-slate-600 hover:text-green-700">
                  Track Existing Order
                </Link>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex w-fit items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-500">
            &copy; {new Date().getFullYear()} {settings.shopName}. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
