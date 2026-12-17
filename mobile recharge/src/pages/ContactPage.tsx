import React, { useState } from 'react';

const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Plan Inquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please enter a message of at least 10 characters.');
      return;
    }
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Support Desk</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 tracking-tight">Contact Campus Helpdesk</h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            Have questions regarding mobile plans, recharge transactions, or subscriber
            account status? Reach out to the utility desk below.
          </p>

          <dl className="mt-8 space-y-5 text-sm border-t border-slate-200 pt-6">
            <div>
              <dt className="text-slate-500">Support Hours</dt>
              <dd className="mt-1 font-semibold text-slate-900">Monday – Saturday · 09:00 AM to 06:00 PM</dd>
            </div>
            <div>
              <dt className="text-slate-500">Academic Helpdesk Email</dt>
              <dd className="mt-1 font-semibold text-indigo-600 font-mono-tabular">support@rechargehub.edu</dd>
            </div>
            <div>
              <dt className="text-slate-500">Campus Telecom Counter</dt>
              <dd className="mt-1 font-semibold text-slate-900">Student Utility Block, Room 204</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7">
          <div className="card-elevated rounded-3xl p-8">
            <h2 className="text-lg font-bold text-slate-900">Send an Inquiry</h2>

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}
            {submitted && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
                Your inquiry has been recorded. Our campus support desk will follow up shortly.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contactName" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="contactName"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setSubmitted(false);
                      setName(e.target.value);
                    }}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label htmlFor="contactEmail" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contactEmail"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setSubmitted(false);
                      setEmail(e.target.value);
                    }}
                    placeholder="you@campus.edu"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contactSubject" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Topic
                </label>
                <select
                  id="contactSubject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="Plan Inquiry">Plan Inquiry</option>
                  <option value="Recharge Transaction Support">Recharge Transaction Support</option>
                  <option value="Subscriber Account Issue">Subscriber Account Issue</option>
                  <option value="Academic Project Feedback">Academic Project Feedback</option>
                </select>
              </div>

              <div>
                <label htmlFor="contactMessage" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Message
                </label>
                <textarea
                  id="contactMessage"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => {
                    setSubmitted(false);
                    setMessage(e.target.value);
                  }}
                  placeholder="Describe how we can help..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-colors"
              >
                Submit Message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
