import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Send,
  CreditCard,
  Settings,
  HelpCircle,
  LogOut,
  Landmark,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Accounts", icon: Wallet },
  { name: "Transactions", icon: ArrowLeftRight },
  { name: "Transfers", icon: Send },
  { name: "Payments", icon: CreditCard },
];

function Sidebar({ activePage = "Dashboard", onNavigate, onLogout }) {
  return (
    <aside className="hidden min-h-screen w-64 shrink-0 flex-col bg-[#172B4D] px-5 py-7 text-white md:flex">
      {/* Logo */}
      <div className="mb-12 flex items-center gap-3 px-2">
        <div className="rounded-xl bg-blue-500 p-2.5">
          <Landmark size={24} />
        </div>

        <div>
          <h1 className="text-xl font-bold">DigitalBank</h1>
          <p className="text-xs text-slate-300">Banking System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Main Menu
        </p>

        <div className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.name;

            return (
              <button
                key={item.name}
                onClick={() => onNavigate?.(item.name)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Menu */}
      <div className="space-y-2 border-t border-white/10 pt-5">
        <button
          onClick={() => onNavigate?.("Settings")}
          className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
            activePage === "Settings"
              ? "bg-blue-600 text-white shadow-lg"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Settings size={19} />
          Settings
        </button>

        <button
          onClick={() => onNavigate?.("Help & Support")}
          className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
            activePage === "Help & Support"
              ? "bg-blue-600 text-white shadow-lg"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <HelpCircle size={19} />
          Help & Support
        </button>

        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-300 hover:bg-white/10"
        >
          <LogOut size={19} />
          Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
