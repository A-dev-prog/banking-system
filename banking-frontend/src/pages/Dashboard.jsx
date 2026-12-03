import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import BalanceCard from "../components/BalanceCard";
import TransactionTable from "../components/TransactionTable";
import { getAccount } from "../api/accountApi";
import accountConfig from "../config/accountConfig";
import TransferMoney from "../components/TransferMoney";
import AddMoney from "../components/AddMoney";
import { Send, CreditCard, PlusCircle, Download } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

function Dashboard() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTransfer, setShowTransfer] = useState(false);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [transactionRefreshKey, setTransactionRefreshKey] = useState(0);

   const { keycloak } = useAuth();


  // Fetch account details
  const fetchAccount = useCallback(async () => {
    try {
      setError("");
      const response = await getAccount(accountConfig.accountNumber);
      setAccount(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load account details.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial account loading
  useEffect(() => {
    fetchAccount();
  }, [fetchAccount]);

  // Refresh balance and transaction history
  const refreshDashboard = async () => {
    await fetchAccount();
    setTransactionRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#F5F7FB]">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <main className="min-w-0 flex-1">
        <Header />

        <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
          {/* Dashboard Header */}
          <section className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-[#172B4D] sm:text-2xl">
                Good Evening, {account?.accountHolderName || "Account Holder"}!
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Here's what's happening with your finances today.
              </p>
            </div>

            <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4169E1] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto">
              <Download size={18} />
              Download Statement
            </button>
          </section>

          {/* Loading and Error */}
          {loading && (
            <p className="text-sm text-slate-500">Loading account details...</p>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </p>
          )}

          {/* Balance Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <BalanceCard
              title="Total Balance"
              amount={account?.balance ?? 0}
              change="Live balance"
              type="balance"
            />

            <BalanceCard
              title="Total Income"
              amount={57000}
              change="+12.5%"
              type="income"
            />

            <BalanceCard
              title="Total Expenses"
              amount={28500}
              change="-3.4%"
              type="expense"
            />
          </section>

          {/* Account Details */}
          {account && (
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
          )}

          {/* Quick Actions */}
          <section>
            <h2 className="mb-4 text-lg font-bold text-[#172B4D]">
              Quick Actions
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <button
                onClick={() => setShowAddMoney(true)}
                className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 text-sm font-semibold text-[#172B4D] shadow-sm transition hover:border-blue-200 hover:bg-blue-50"
              >
                <PlusCircle className="shrink-0 text-blue-600" size={20} />
                Add Money
              </button>
              {/* Add Money Form */}
              {showAddMoney && (
                <AddMoney
                  accountNumber={account?.accountNumber}
                  onClose={() => setShowAddMoney(false)}
                  onPaymentSuccess={refreshDashboard}
                />
              )}

              <button className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 text-sm font-semibold text-[#172B4D] shadow-sm transition hover:border-blue-200 hover:bg-blue-50">
                <CreditCard className="shrink-0 text-blue-600" size={20} />
                Pay Bills
              </button>

              <button className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 text-sm font-semibold text-[#172B4D] shadow-sm transition hover:border-blue-200 hover:bg-blue-50">
                <PlusCircle className="shrink-0 text-blue-600" size={20} />
                Add Account
              </button>

              <button className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 text-sm font-semibold text-[#172B4D] shadow-sm transition hover:border-blue-200 hover:bg-blue-50">
                <Download className="shrink-0 text-blue-600" size={20} />
                Statement
              </button>
            </div>
          </section>

          {/* Transfer Money Form */}
          {showTransfer && (
            <TransferMoney
              accountNumber={account?.accountNumber}
              onClose={() => setShowTransfer(false)}
              onTransferSuccess={refreshDashboard}
            />
          )}

          {/* Transaction History */}
          <TransactionTable
            key={transactionRefreshKey}
            accountNumber={account?.accountNumber}
          />
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
