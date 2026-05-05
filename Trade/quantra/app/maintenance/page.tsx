import { Wrench, Clock, Zap } from "lucide-react";

export default function MaintenancePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-dark p-4">
      <div className="w-full max-w-2xl text-center">
        {/* Logo */}
        <div className="inline-flex items-center gap-2 mb-8">
          <div className="h-12 w-12 rounded-lg bg-gradient-neon flex items-center justify-center">
            <Zap className="h-7 w-7 text-white" />
          </div>
          <span className="text-3xl font-bold">QUANTRA</span>
        </div>

        {/* Maintenance Content */}
        <div className="glass rounded-2xl p-12">
          <div className="h-24 w-24 rounded-full bg-primary-500/10 flex items-center justify-center mx-auto mb-8">
            <Wrench className="h-12 w-12 text-primary-500" />
          </div>

          <h1 className="text-4xl font-bold mb-4">System Maintenance</h1>
          <p className="text-xl text-gray-400 mb-8">
            QUANTRA is currently undergoing scheduled maintenance to improve your experience.
          </p>

          <div className="inline-flex items-center gap-2 bg-dark-800/50 rounded-lg px-6 py-3 mb-8">
            <Clock className="h-5 w-5 text-primary-500" />
            <span className="font-semibold">Estimated completion: 2 hours</span>
          </div>

          <div className="space-y-6 text-left max-w-md mx-auto">
            <div className="p-4 rounded-lg bg-dark-800/30 border border-dark-700">
              <h3 className="font-semibold mb-2">What&apos;s happening?</h3>
              <p className="text-sm text-gray-400">
                We&apos;re performing essential system upgrades and security enhancements to ensure optimal performance.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-dark-800/30 border border-dark-700">
              <h3 className="font-semibold mb-2">What you can do</h3>
              <ul className="text-sm text-gray-400 space-y-1 list-disc pl-5">
                <li>Check back in a few hours</li>
                <li>Follow our Telegram channel for updates</li>
                <li>Contact support if you have urgent inquiries</li>
              </ul>
            </div>

            <div className="p-4 rounded-lg bg-dark-800/30 border border-dark-700">
              <h3 className="font-semibold mb-2">Need assistance?</h3>
              <p className="text-sm text-gray-400">
                Email: support@quantra.com<br />
                Telegram: @quantra_support
              </p>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-dark-700">
            <p className="text-sm text-gray-500">
              Thank you for your patience. We&apos;re working hard to bring you an even better trading experience.
            </p>
            <p className="text-xs text-gray-600 mt-2">
              © 2024 QUANTRA — Intelligent Trading Platform
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}