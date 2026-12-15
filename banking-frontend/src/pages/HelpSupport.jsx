
import {
  HelpCircle,
  Wallet,
  ArrowLeftRight,
  CreditCard,
  ShieldCheck,
  Mail,
} from "lucide-react";

const faqs = [
  {
    question: "How can I transfer money?",
    answer:
      "Open Transfers from the sidebar, enter the receiver's account number and amount, and submit the transfer. Complete OTP verification if requested.",
    icon: ArrowLeftRight,
  },
  {
    question: "How can I add money to my account?",
    answer:
      "Go to Dashboard and select Add Money. Enter the amount and complete the Razorpay payment process.",
    icon: Wallet,
  },
  {
    question: "Where can I see my transactions?",
    answer:
      "Open Transactions from the sidebar to view your transaction history.",
    icon: CreditCard,
  },
  {
    question: "How is my account secured?",
    answer:
      "Your application uses Keycloak authentication and JWT-based authorization. Some transactions may also require OTP verification.",
    icon: ShieldCheck,
  },
];

function HelpSupport() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B4D]">
          Help & Support
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Find answers to common questions about DigitalBank.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-bold text-[#172B4D]">
          Frequently Asked Questions
        </h2>

        <div className="space-y-5">
          {faqs.map((faq, index) => {
            const Icon = faq.icon;

            return (
              <div
                key={index}
                className="flex gap-4 border-b border-slate-100 pb-5 last:border-0 last:pb-0"
              >
                <div className="h-fit rounded-lg bg-blue-50 p-2 text-blue-600">
                  <Icon size={20} />
                </div>

                <div>
                  <h3 className="font-semibold text-[#172B4D]">
                    {faq.question}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {faq.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <Mail className="text-blue-600" size={22} />

          <div>
            <h2 className="text-lg font-bold text-[#172B4D]">
              Contact Support
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              For assistance, contact the application support team.
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-500">
          Support email: Configure your project support email here.
        </p>
      </section>
    </div>
  );
}

export default HelpSupport;
