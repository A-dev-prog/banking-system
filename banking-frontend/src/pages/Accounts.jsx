
import { Wallet, User, Mail, Phone, Calendar, ShieldCheck, CreditCard } from "lucide-react";

function Accounts({ account }) {
  if (!account) {
    return (
      <div className="rounded-xl bg-white p-8 text-center shadow-sm">
        <p className="text-gray-500">Account information is unavailable.</p>
      </div>
    );
  }

  const details = [
    {
      label: "Account Holder",
      value: account.accountHolderName,
      icon: User,
    },
    {
      label: "Account Number",
      value: account.accountNumber,
      icon: CreditCard,
    },
    {
      label: "Account Type",
      value: account.accountType,
      icon: Wallet,
    },
    {
      label: "Email Address",
      value: account.email,
      icon: Mail,
    },
    {
      label: "Phone Number",
      value: account.phone,
      icon: Phone,
    },
    {
      label: "Daily Transaction Limit",
      value: `₹${Number(account.dailyTransactionLimit).toLocaleString("en-IN")}`,
      icon: ShieldCheck,
    },
    {
      label: "Account Created",
      value: account.createdAt
        ? new Date(account.createdAt).toLocaleDateString("en-IN")
        : "N/A",
      icon: Calendar,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D]">
          My Accounts
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          View your account information and details.
        </p>
      </div>

      <div className="rounded-2xl bg-[#172B4D] p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <p className="text-sm text-blue-200">Available Balance</p>
          <Wallet size={25} />
        </div>

        <h2 className="mt-4 text-3xl font-bold">
          ₹{Number(account.balance).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </h2>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs text-blue-200">Account Holder</p>
            <p className="mt-1 font-medium">
              {account.accountHolderName}
            </p>
          </div>

          <span className="rounded-full bg-white/15 px-3 py-1 text-xs">
            {account.status}
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-[#172B4D]">
          Account Details
        </h2>

        <div className="grid gap-6 sm:grid-cols-2">
          {details.map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.label} className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Icon size={19} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-gray-500">
                    {item.label}
                  </p>
                  <p className="mt-1 break-words text-sm font-medium text-gray-800">
                    {item.value || "N/A"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Accounts;
