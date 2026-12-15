import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import BalanceCard from "../components/BalanceCard";
import TransactionTable from "../components/TransactionTable";
import { getMyAccount, createAccount } from "../api/accountApi";
import TransferMoney from "../components/TransferMoney";
import AddMoney from "../components/AddMoney";
import { PlusCircle, Download } from "lucide-react";
import {
  getTransactionSummary,
  getTransactionHistory,
} from "../api/transactionApi";
import { useAuth } from "../auth/useAuth";
import Payments from "./Payments";
import Accounts from "./Accounts";
import Settings from "./Settings";
import HelpSupport from "./HelpSupport";

function Dashboard() {
  const { keycloak, logout } = useAuth();

  const userProfile = keycloak?.tokenParsed;

  const [activePage, setActivePage] = useState("Dashboard");
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTransfer, setShowTransfer] = useState(false);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [summary, setSummary] = useState(null);
  const [needsAccount, setNeedsAccount] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);

  const [accountForm, setAccountForm] = useState({
    accountHolderName: userProfile?.name || "",
    email: userProfile?.email || "",
    phone: "",
    accountType: "SAVINGS",
    initialDeposit: "1000",
  });

  const fetchAccount = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setNeedsAccount(false);

      let response;

      try {
        response = await getMyAccount();
      } catch (err) {
        setAccount(null);
        setSummary(null);

        if (err.response?.status === 404) {
          setNeedsAccount(true);
        } else {
          setError(
            err.response?.data?.message || "Unable to load account details.",
          );
        }

        return;
      }

      setAccount(response.data);

      try {
        const summaryResponse = await getTransactionSummary(
          response.data.accountNumber,
        );

        setSummary(summaryResponse.data);
      } catch {
        setSummary(null);
        setError("Account loaded, but transaction summary is unavailable.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccount();
  }, [fetchAccount]);

  const refreshDashboard = async () => {
    await fetchAccount();
  };

  const handleAccountFormChange = (e) => {
    const { name, value } = e.target;

    setAccountForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();

    try {
      setCreatingAccount(true);
      setError("");

      await createAccount({
        ...accountForm,
        initialDeposit: Number(accountForm.initialDeposit),
      });

      await fetchAccount();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create your bank account.",
      );
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleNavigation = (page) => {
    setActivePage(page);

    if (page === "Transfers") {
      setShowTransfer(true);
    } else {
      setShowTransfer(false);
    }
  };

  const handleDownloadStatement = async () => {
    try {
      setError("");

      const response = await getTransactionHistory(account.accountNumber);
      const transactions = response.data;

      if (!transactions || transactions.length === 0) {
        setError("No transactions available to download.");
        return;
      }

      const headers = [
        "Transaction ID",
        "Date",
        "Type",
        "Sender Account",
        "Receiver Account",
        "Amount",
        "Status",
        "Description",
        "Reference Number",
      ];

      const rows = transactions.map((transaction) => [
        transaction.id,
        transaction.createdAt,
        transaction.type,
        transaction.senderAccountNumber,
        transaction.receiverAccountNumber,
        transaction.amount,
        transaction.status,
        transaction.description,
        transaction.referenceNumber,
      ]);

      const escapeCSV = (value) =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

      const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map((row) => row.map(escapeCSV).join(",")),
      ].join("\n");

      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `bank-statement-${account.accountNumber}-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to download your statement.",
      );
    }
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#F5F7FB]">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigation}
        onLogout={logout}
      />

      <main className="min-w-0 flex-1">
        <Header />

        <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
          {loading && (
            <p className="text-sm text-slate-500">Loading account details...</p>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </p>
          )}

          {needsAccount && !loading && (
            <section className="mx-auto max-w-xl rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#172B4D]">
                Open Your Bank Account
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                You don't have a bank account yet. Complete the details below to
                get started.
              </p>

              <form onSubmit={handleCreateAccount} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    name="accountHolderName"
                    value={accountForm.accountHolderName}
                    onChange={handleAccountFormChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={accountForm.email}
                    onChange={handleAccountFormChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={accountForm.phone}
                    onChange={handleAccountFormChange}
                    pattern="[0-9]{10}"
                    maxLength={10}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Account Type
                  </label>
                  <select
                    name="accountType"
                    value={accountForm.accountType}
                    onChange={handleAccountFormChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="SAVINGS">Savings</option>
                    <option value="CURRENT">Current</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Initial Deposit (₹)
                  </label>
                  <input
                    type="number"
                    name="initialDeposit"
                    value={accountForm.initialDeposit}
                    onChange={handleAccountFormChange}
                    min="0.01"
                    step="0.01"
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingAccount}
                  className="w-full rounded-xl bg-[#4169E1] px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creatingAccount
                    ? "Creating Account..."
                    : "Create Bank Account"}
                </button>
              </form>
            </section>
          )}

          {account && (
            <>
              {activePage === "Transactions" ? (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-2xl font-bold text-[#172B4D]">
                      Transactions
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      View and manage your transaction history.
                    </p>
                  </div>

                  <TransactionTable accountNumber={account.accountNumber} />
                </div>
              ) : activePage === "Accounts" ? (
                <Accounts account={account} />
              ) : activePage === "Payments" ? (
                <Payments accountNumber={account.accountNumber} />
              ) : activePage === "Settings" ? (
                <Settings userProfile={userProfile} account={account} />
              ) : activePage === "Help & Support" ? (
                <HelpSupport />
              ) : activePage === "Dashboard" || activePage === "Transfers" ? (
                <>
                  <section className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <h1 className="text-xl font-bold text-[#172B4D] sm:text-2xl">
                        Good Evening,{" "}
                        {account.accountHolderName || "Account Holder"}!
                      </h1>

                      <p className="mt-1 text-sm text-slate-500">
                        Here's what's happening with your finances today.
                      </p>
                    </div>

                    <button
                      onClick={handleDownloadStatement}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4169E1] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
                    >
                      <Download size={18} />
                      Download Statement
                    </button>
                  </section>

                  <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <BalanceCard
                      title="Total Balance"
                      amount={account.balance ?? 0}
                      change="Live balance"
                      type="balance"
                    />

                    <BalanceCard
                      title="Total Income"
                      amount={summary?.totalIncome ?? 0}
                      change="Completed transactions"
                      type="income"
                    />

                    <BalanceCard
                      title="Total Expenses"
                      amount={summary?.totalExpenses ?? 0}
                      change="Completed transactions"
                      type="expense"
                    />
                  </section>

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-bold text-[#172B4D]">
                      Account Details
                    </h2>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-xs text-slate-500">Account Number</p>
                        <p className="mt-1 font-semibold text-[#172B4D]">
                          {account.accountNumber}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Account Type</p>
                        <p className="mt-1 font-semibold text-[#172B4D]">
                          {account.accountType}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Account Status</p>
                        <p className="mt-1 font-semibold text-emerald-600">
                          {account.status}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h2 className="mb-4 text-lg font-bold text-[#172B4D]">
                      Quick Actions
                    </h2>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        onClick={() => setShowAddMoney(true)}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 text-sm font-semibold text-[#172B4D] shadow-sm transition hover:border-blue-200 hover:bg-blue-50"
                      >
                        <PlusCircle
                          className="shrink-0 text-blue-600"
                          size={20}
                        />
                        Add Money
                      </button>
                    </div>
                  </section>

                  {showAddMoney && (
                    <AddMoney
                      accountNumber={account.accountNumber}
                      onClose={() => setShowAddMoney(false)}
                      onPaymentSuccess={refreshDashboard}
                    />
                  )}

                  {showTransfer && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                      <div className="w-full max-w-lg">
                        <TransferMoney
                          accountNumber={account.accountNumber}
                          onClose={() => {
                            setShowTransfer(false);
                            setActivePage("Dashboard");
                          }}
                          onTransferSuccess={refreshDashboard}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#172B4D]">
                    {activePage}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    This section will be implemented next.
                  </p>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
