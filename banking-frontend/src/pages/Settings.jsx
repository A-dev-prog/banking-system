
import { User, Mail, AtSign, ShieldCheck } from "lucide-react";

function Settings({ userProfile, account }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile and account information.
        </p>
      </div>

      {/* Profile Information */}
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <User className="text-blue-600" size={22} />
          <h2 className="text-lg font-bold text-[#172B4D]">
            Profile Information
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="text-sm text-slate-500">Full Name</label>
            <p className="mt-1 font-semibold text-[#172B4D]">
              {userProfile?.name || "Not available"}
            </p>
          </div>

          <div>
            <label className="text-sm text-slate-500">Username</label>
            <p className="mt-1 font-semibold text-[#172B4D]">
              {userProfile?.preferred_username || "Not available"}
            </p>
          </div>

          <div>
            <label className="text-sm text-slate-500">Email Address</label>
            <p className="mt-1 flex items-center gap-2 font-semibold text-[#172B4D]">
              <Mail size={16} className="text-slate-400" />
              {userProfile?.email || "Not available"}
            </p>
          </div>
        </div>
      </section>

      {/* Bank Account Information */}
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <AtSign className="text-blue-600" size={22} />
          <h2 className="text-lg font-bold text-[#172B4D]">
            Bank Account Information
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="text-sm text-slate-500">Account Number</label>
            <p className="mt-1 font-semibold text-[#172B4D]">
              {account?.accountNumber || "Not available"}
            </p>
          </div>

          <div>
            <label className="text-sm text-slate-500">Account Type</label>
            <p className="mt-1 font-semibold text-[#172B4D]">
              {account?.accountType || "Not available"}
            </p>
          </div>

          <div>
            <label className="text-sm text-slate-500">Account Status</label>
            <p className="mt-1 font-semibold text-emerald-600">
              {account?.status || "Not available"}
            </p>
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-blue-600" size={22} />
          <div>
            <h2 className="text-lg font-bold text-[#172B4D]">
              Security
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your account authentication is managed securely by Keycloak.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Settings;
