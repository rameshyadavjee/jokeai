'use client'
import { useState, useEffect } from 'react'
import { useSession }          from 'next-auth/react'
import { plansApi, subscriptionApi } from '@/lib/api'
import type { Plan, SubscriptionStatus } from '@/lib/api'

declare global { interface Window { Razorpay: any } }

export default function SubscriptionPage() {
  const { data: session }               = useSession()
  const token                           = session?.user?.laravelToken

  const [plans, setPlans]               = useState<Plan[]>([])
  const [subscription, setSub]          = useState<SubscriptionStatus | null>(null)
  const [loading, setLoading]           = useState(true)
  const [payLoading, setPayLoading]     = useState<number | null>(null) // plan id being paid
  const [message, setMessage]           = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // ─── Load plans + subscription ───────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      plansApi.list(),
      token ? subscriptionApi.status(token) : Promise.resolve({ data: null, error: null }),
    ]).then(([plansRes, subRes]) => {
      if (plansRes.data?.plans) setPlans(plansRes.data.plans)
      if (subRes.data?.subscription) setSub(subRes.data.subscription)
      setLoading(false)
    })
  }, [token])

  // ─── Load Razorpay script ────────────────────────────────────────────────
  const loadRazorpay = () =>
    new Promise<void>((resolve) => {
      if (window.Razorpay) { resolve(); return }
      const s    = document.createElement('script')
      s.src      = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload   = () => resolve()
      document.body.appendChild(s)
    })

  // ─── Handle Subscribe / Upgrade ──────────────────────────────────────────
  const handleSubscribe = async (plan: Plan) => {
    if (!token) return
    setPayLoading(plan.id)
    setMessage(null)

    const { data: orderData, error } = await subscriptionApi.createOrder(token, plan.id)

    if (error || !orderData) {
      setMessage({ type: 'error', text: error || 'Failed to create order.' })
      setPayLoading(null)
      return
    }

    await loadRazorpay()

    const isUpgrade = subscription?.is_active && plan.joke_limit > (subscription?.jokes_limit || 0)

    const options = {
      key:         orderData.key_id,
      amount:      orderData.amount,
      currency:    orderData.currency,
      name:        'JokeAI',
      description: isUpgrade
        ? `Upgrade to ${plan.name} — ₹${plan.price}/month`
        : `${plan.name} — ₹${plan.price}/month`,
      order_id:    orderData.order_id,
      prefill: {
        name:  session?.user?.name,
        email: session?.user?.email,
      },
      theme: { color: '#059669' },

      handler: async (response: any) => {
        const { data: verifyData, error: verifyError } = await subscriptionApi.verifyPayment(token, {
          razorpay_order_id:   response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature:  response.razorpay_signature,
        })

        if (verifyError) {
          setMessage({ type: 'error', text: verifyError })
        } else {
          setMessage({ type: 'success', text: verifyData?.message || 'Subscription activated!' })
          // Reload subscription
          const { data } = await subscriptionApi.status(token)
          if (data?.subscription) setSub(data.subscription)
        }
        setPayLoading(null)
      },

      modal: { ondismiss: () => setPayLoading(null) },
    }

    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  // ─── Cancel ──────────────────────────────────────────────────────────────
  const handleCancel = async () => {
    if (!token || !confirm('Cancel your subscription? You keep access until expiry.')) return

    const { data, error } = await subscriptionApi.cancel(token)

    if (error) {
      setMessage({ type: 'error', text: error })
    } else {
      setMessage({ type: 'success', text: data?.message || 'Subscription cancelled.' })
      const { data: subData } = await subscriptionApi.status(token)
      if (subData?.subscription) setSub(subData.subscription)
      else setSub(null)
    }
  }

  const currentPlanId = subscription?.plan?.id

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {[1,2,3].map(i => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse h-32"/>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Subscription Plans</h1>
        <p className="text-sm text-gray-500 mt-1">Choose the plan that fits your comedy needs</p>
      </div>

      {/* Message */}
      {message && (
        <div className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
          message.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          {message.type === 'success' ? '✓' : '✕'} {message.text}
        </div>
      )}

      {/* Current plan usage */}
      {subscription?.is_active && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-700">Current Plan</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-lg font-bold text-gray-900">{subscription.plan?.name}</span>
                <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Active</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">₹{subscription.amount}</p>
              <p className="text-xs text-gray-400">per month</p>
            </div>
          </div>

          {/* Usage bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Jokes used</span>
              <span>
                <strong className="text-gray-900">{subscription.jokes_used}</strong>
                {' / '}
                <strong className="text-gray-900">{subscription.total_available}</strong>
                {subscription.jokes_carried_over > 0 && (
                  <span className="text-emerald-600 ml-1">
                    (+{subscription.jokes_carried_over} carried over)
                  </span>
                )}
              </span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  subscription.usage_percentage >= 90 ? 'bg-red-500'   :
                  subscription.usage_percentage >= 70 ? 'bg-amber-400' :
                  'bg-emerald-500'
                }`}
                style={{ width: `${subscription.usage_percentage}%` }}
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className={
                subscription.is_limit_reached ? 'text-red-600 font-medium' : 'text-gray-400'
              }>
                {subscription.is_limit_reached
                  ? '⚠️ Limit reached — upgrade or renew to continue'
                  : `${subscription.jokes_remaining} jokes remaining`
                }
              </span>
              <span className="text-gray-400">
                Expires {new Date(subscription.ends_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>

          {/* Cancel button */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <button
              onClick={handleCancel}
              className="text-xs text-red-500 hover:text-red-700 hover:underline"
            >
              Cancel subscription
            </button>
          </div>
        </div>
      )}

      {/* Plans grid */}
      <div>
        <h2 className="text-sm font-medium text-gray-500 mb-4">
          {subscription?.is_active ? 'Upgrade or Renew Your Plan' : 'Choose a Plan'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((plan, index) => {
            const isCurrent    = plan.id === currentPlanId && subscription?.is_active
            const isUpgrade    = subscription?.is_active && plan.joke_limit > (subscription?.jokes_limit || 0)
            const isDowngrade  = subscription?.is_active && plan.joke_limit < (subscription?.jokes_limit || 0)
            const isPopular    = index === 2 // Plan C is most popular
            const isPaying     = payLoading === plan.id

            return (
              <div
                key={plan.id}
                className={`relative bg-white rounded-2xl border p-5 transition-all ${
                  isCurrent     ? 'border-emerald-400 ring-2 ring-emerald-100' :
                  isPopular     ? 'border-blue-300 ring-2 ring-blue-50'        :
                  'border-gray-100 hover:border-gray-200'
                }`}
              >
                {/* Badges */}
                {isCurrent && (
                  <div className="absolute -top-3 left-4 bg-emerald-600 text-white text-[10px] font-semibold px-3 py-1 rounded-full">
                    Current Plan
                  </div>
                )}
                {isPopular && !isCurrent && (
                  <div className="absolute -top-3 left-4 bg-blue-600 text-white text-[10px] font-semibold px-3 py-1 rounded-full">
                    Most Popular
                  </div>
                )}

                {/* Plan details */}
                <div className="mb-4">
                  <h3 className="text-base font-bold text-gray-900">{plan.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="mb-4">
                  <span className="text-3xl font-bold text-gray-900">₹{plan.price}</span>
                  <span className="text-sm text-gray-400">/month</span>
                </div>

                {/* Feature */}
                <div className="flex items-center gap-2 mb-5 bg-gray-50 rounded-xl px-3 py-2.5">
                  <span className="text-lg">😂</span>
                  <span className="text-sm font-semibold text-gray-800">
                    {plan.joke_limit} jokes per month
                  </span>
                </div>

                {/* Features list */}
                <div className="space-y-2 mb-5">
                  {[
                    'AI joke generation',
                    'Video generation',
                    'Download & share',
                    plan.joke_limit >= 50 ? 'Priority processing' : null,
                    plan.joke_limit >= 100 ? 'Premium support' : null,
                  ].filter(Boolean).map((f) => (
                    <div key={f} className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg width="8" height="6" viewBox="0 0 10 8" fill="none">
                          <path d="M1 4L3.5 6.5L9 1" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <span className="text-xs text-gray-600">{f}</span>
                    </div>
                  ))}
                </div>

                {/* CTA Button */}
                {isCurrent ? (
                  // Current plan — show renew button only if limit reached
                  subscription?.is_limit_reached ? (
                    <button
                      onClick={() => handleSubscribe(plan)}
                      disabled={isPaying}
                      className="w-full h-10 bg-amber-500 text-white rounded-xl text-sm font-medium
                                 hover:bg-amber-600 transition-colors disabled:opacity-60
                                 flex items-center justify-center gap-2"
                    >
                      {isPaying ? <Spinner /> : '↺ Renew Same Plan'}
                    </button>
                  ) : (
                    <div className="w-full h-10 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border border-emerald-200">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      Active Plan
                    </div>
                  )
                ) : isUpgrade ? (
                  <button
                    onClick={() => handleSubscribe(plan)}
                    disabled={isPaying}
                    className="w-full h-10 bg-blue-600 text-white rounded-xl text-sm font-medium
                               hover:bg-blue-700 transition-colors disabled:opacity-60
                               flex items-center justify-center gap-2"
                  >
                    {isPaying ? <Spinner /> : '⬆ Upgrade Plan'}
                  </button>
                ) : isDowngrade ? (
                  <button
                    onClick={() => handleSubscribe(plan)}
                    disabled={isPaying}
                    className="w-full h-10 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium
                               hover:bg-gray-50 transition-colors disabled:opacity-60
                               flex items-center justify-center gap-2"
                  >
                    {isPaying ? <Spinner /> : '⬇ Switch Plan'}
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan)}
                    disabled={isPaying}
                    className="w-full h-10 bg-emerald-600 text-white rounded-xl text-sm font-medium
                               hover:bg-emerald-700 transition-colors disabled:opacity-60
                               flex items-center justify-center gap-2"
                  >
                    {isPaying ? <Spinner /> : `Subscribe — ₹${plan.price}/mo`}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Info note */}
      <div className="bg-gray-50 rounded-xl p-4 flex items-start gap-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8" className="flex-shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8"  x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p className="text-xs text-gray-500 leading-relaxed">
          When upgrading, your remaining unused jokes carry over to the new plan.
          All plans renew monthly. Cancel anytime and keep access until the billing period ends.
          Payments are processed securely by Razorpay.
        </p>
      </div>

    </div>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
    </svg>
  )
}
