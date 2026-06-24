/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Check, Shield, Loader, CreditCard, Sparkles, AlertCircle } from 'lucide-react';

interface PricingProps {
  user: any;
  onPlanUpdate: (updatedUser: any) => void;
  onLoginClick: () => void;
}

export default function Pricing({ user, onPlanUpdate, onLoginClick }: PricingProps) {
  const [showCheckout, setShowCheckout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [name, setName] = useState('');

  const freeFeatures = [
    '5 free PDF conversions daily',
    'Full access to Merge, Split, and Compress',
    'PDF to Image & Image to PDF conversion',
    'Standard execution priority',
    'Dashboard state tracking',
  ];

  const proFeatures = [
    '1,000 conversions daily (Practically unlimited)',
    'Ultra-fast server-side processing queue',
    'Up to 50MB per document upload limit',
    'No file expiration (Persistent conversion history logs)',
    'Enterprise-grade PDF security engines',
    '24/7 Priority support channel',
  ];

  const handleUpgrade = async () => {
    if (!user) {
      onLoginClick();
      return;
    }
    if (user.plan === 'pro') return;
    setShowCheckout(true);
  };

  const handleCancelSub = async () => {
    if (!user) return;
    if (!window.confirm('Are you sure you want to cancel your Pro plan subscription? You will return to the 5 daily document limit.')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/billing/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`,
        }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to cancel plan');
      onPlanUpdate(data.user);
      alert('Subscription cancelled successfully. You are now on the Free Plan.');
    } catch (error: any) {
      alert(error.message || 'Failed to cancel subscription.');
    } finally {
      setLoading(false);
    }
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setCheckoutError('');

    if (!cardNumber || !expiry || !cvc || !name) {
      setCheckoutError('Please fill in all credit card details.');
      setLoading(false);
      return;
    }

    // Simulate payment transaction latency
    setTimeout(async () => {
      try {
        const response = await fetch('/api/billing/subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer token_${user.id}`,
          }
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Subscription upgrade failed');
        }

        onPlanUpdate(data.user);
        setShowCheckout(false);
        // Reset card details
        setCardNumber('');
        setExpiry('');
        setCvc('');
        setName('');
      } catch (err: any) {
        setCheckoutError(err.message || 'Payment processing failed');
      } finally {
        setLoading(false);
      }
    }, 1500);
  };

  return (
    <div className="space-y-8 animate-fade-in text-[#2d2d2a] max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="text-center space-y-2 py-4">
        <h1 className="text-3xl font-serif font-bold tracking-tight text-[#2d2d2a]">Simple, Professional Pricing</h1>
        <p className="text-sm text-[#6b6658] max-w-md mx-auto leading-relaxed font-medium">
          Start for free to try out our lightning fast PDF manipulation tools, then upgrade to Pro when you need unlimited document power.
        </p>
      </div>

      {/* Plans Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch pt-4">
        {/* Free Plan Card */}
        <div className="p-8 bg-white border border-[#e8e4dc] rounded-3xl flex flex-col justify-between space-y-8 relative shadow-sm">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider font-mono">Starter Tier</span>
              <h2 className="text-2xl font-serif font-bold text-[#2d2d2a] mt-1">Free Sandbox</h2>
            </div>
            <p className="text-xs text-[#6b6658] leading-relaxed font-medium">
              Perfect for students, individuals, or anyone needing quick, occasional document merges, page splits, and compressions.
            </p>
            <div className="flex items-baseline">
              <span className="text-4xl font-serif font-bold text-[#2d2d2a]">$0</span>
              <span className="text-sm text-[#8c887d] font-semibold ml-1">/ month</span>
            </div>
            <ul className="space-y-3 pt-4 border-t border-[#e8e4dc] text-xs text-[#6b6658] font-medium">
              {freeFeatures.map((feat, i) => (
                <li key={i} className="flex items-center space-x-2.5">
                  <Check className="w-4 h-4 text-[#5a5a40] flex-shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            disabled={user?.plan === 'free'}
            className="w-full py-2.5 px-4 bg-[#f5f2ed] hover:bg-[#ede9e1] disabled:bg-[#fcfbf9] disabled:text-[#8c887d] text-[#6b6658] text-xs font-bold rounded-xl transition-all border border-[#e8e4dc]"
          >
            {user?.plan === 'free' ? 'Currently Active' : 'Basic Tier'}
          </button>
        </div>

        {/* Pro Plan Card */}
        <div className="p-8 bg-white border-2 border-[#5a5a40] rounded-3xl flex flex-col justify-between space-y-8 relative shadow-lg shadow-[#5a5a40]/5">
          <div className="absolute top-0 right-6 -translate-y-1/2 bg-[#5a5a40] text-white text-[9px] font-bold uppercase tracking-wider px-3 py-1 rounded-full flex items-center">
            <Sparkles className="w-3 h-3 mr-1" /> Popular
          </div>
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-bold text-[#5a5a40] uppercase tracking-wider font-mono">Professional Tier</span>
              <h2 className="text-2xl font-serif font-bold text-[#2d2d2a] mt-1">Pro Power</h2>
            </div>
            <p className="text-xs text-[#6b6658] leading-relaxed font-medium">
              Designed for businesses, real-estate agents, and creators processing tens of heavy documents, catalogs, and images per day.
            </p>
            <div className="flex items-baseline">
              <span className="text-4xl font-serif font-bold text-[#5a5a40]">$2</span>
              <span className="text-sm text-[#8c887d] font-semibold ml-1">/ month</span>
            </div>
            <ul className="space-y-3 pt-4 border-t border-[#e8e4dc] text-xs text-[#2d2d2a] font-medium">
              {proFeatures.map((feat, i) => (
                <li key={i} className="flex items-center space-x-2.5">
                  <Check className="w-4 h-4 text-[#5a5a40] flex-shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {user?.plan === 'pro' ? (
            <button
              onClick={handleCancelSub}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-red-50 hover:bg-red-100/80 text-red-700 text-xs font-bold rounded-xl border border-red-200 transition-all"
            >
              Cancel Subscription
            </button>
          ) : (
            <button
              onClick={handleUpgrade}
              className="w-full py-2.5 px-4 bg-[#5a5a40] hover:bg-[#5a5a40]/90 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-[#5a5a40]/15"
            >
              {user ? 'Upgrade to Pro' : 'Sign in to go Pro'}
            </button>
          )}
        </div>
      </div>

      {/* Stripe Simulated Checkout Modal */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-white border border-[#e8e4dc] rounded-3xl text-[#2d2d2a] shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#e8e4dc]">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5 text-[#5a5a40]" />
                <h3 className="font-serif font-bold text-[#2d2d2a]">Stripe Mock Checkout</h3>
              </div>
              <button 
                onClick={() => setShowCheckout(false)}
                className="text-[#8c887d] hover:text-[#2d2d2a] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="py-4 text-xs text-[#6b6658] flex items-start bg-[#ede9e1]/50 p-3 rounded-xl border border-[#e8e4dc] mt-4 font-medium">
              <AlertCircle className="w-4 h-4 text-[#5a5a40] mr-2 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#5a5a40] mb-0.5">Sandbox Mode Active</p>
                Please use any demo values. This executes a complete API database schema update with zero real charges.
              </div>
            </div>

            {checkoutError && (
              <div className="p-3 mt-4 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 rounded-xl">
                {checkoutError}
              </div>
            )}

            <form onSubmit={submitPayment} className="mt-4 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-[#8c887d] uppercase mb-1">Cardholder Name</label>
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs rounded-xl text-[#2d2d2a] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#8c887d] uppercase mb-1">Card Number</label>
                <input
                  type="text"
                  required
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                  maxLength={19}
                  className="w-full px-3 py-2.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs rounded-xl text-[#2d2d2a] font-mono focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#8c887d] uppercase mb-1">Expiration (MM/YY)</label>
                  <input
                    type="text"
                    required
                    placeholder="12/28"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    maxLength={5}
                    className="w-full px-3 py-2.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs rounded-xl text-[#2d2d2a] font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#8c887d] uppercase mb-1">CVC</label>
                  <input
                    type="password"
                    required
                    placeholder="•••"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    maxLength={3}
                    className="w-full px-3 py-2.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs rounded-xl text-[#2d2d2a] font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#e8e4dc] flex items-center justify-between text-xs text-[#8c887d]">
                <span className="flex items-center text-[10px] uppercase font-bold">
                  <Shield className="w-3.5 h-3.5 text-[#5a5a40] mr-1" /> SSL Secured 256-bit
                </span>
                <span className="font-bold text-[#2d2d2a]">Total Charge: $2.00</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 flex items-center justify-center py-3 bg-[#5a5a40] hover:bg-[#5a5a40]/90 disabled:bg-[#5a5a40]/50 text-white font-bold text-xs rounded-xl shadow-md transition-colors focus:outline-none"
              >
                {loading ? (
                  <Loader className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  'Authorize & Upgrade'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
