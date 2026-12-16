import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface Citizen {
  id: string;
  full_name: string;
  phone_number: string;
  device_id: string | null;
  registered_at: string;
}

export const CitizenRegistry: React.FC = () => {
  const [citizens, setCitizens] = useState<Citizen[]>(() => {
    try {
      const cached = localStorage.getItem('pransetu_cached_citizens');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('pransetu_cached_citizens');
    } catch {
      return true;
    }
  });
  const [error, setError] = useState<string | null>(null);
  const [showPhoneNumbers, setShowPhoneNumbers] = useState(false);

  useEffect(() => {
    fetchCitizens(false);

    // Real-time subscription: instant optimistic updates when citizen registers from Android
    const channel = supabase
      .channel('citizen-registry-realtime-fast')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'registered_citizens' },
        (payload) => {
          console.log('[CitizenRegistry] Instant Real-time event:', payload.eventType, payload);
          if (payload.eventType === 'INSERT' && payload.new) {
            const newCitizen = payload.new as Citizen;
            setCitizens((prev) => {
              const updated = [newCitizen, ...prev.filter((c) => c.id !== newCitizen.id)];
              try { localStorage.setItem('pransetu_cached_citizens', JSON.stringify(updated)); } catch {}
              return updated;
            });
          } else if (payload.eventType === 'DELETE' && payload.old) {
            setCitizens((prev) => {
              const updated = prev.filter((c) => c.id !== payload.old.id);
              try { localStorage.setItem('pransetu_cached_citizens', JSON.stringify(updated)); } catch {}
              return updated;
            });
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const updatedCitizen = payload.new as Citizen;
            setCitizens((prev) => {
              const updated = prev.map((c) => (c.id === updatedCitizen.id ? updatedCitizen : c));
              try { localStorage.setItem('pransetu_cached_citizens', JSON.stringify(updated)); } catch {}
              return updated;
            });
          } else {
            fetchCitizens(true);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchCitizens = async (silent = false) => {
    if (!silent && citizens.length === 0) setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('registered_citizens')
        .select('*')
        .order('registered_at', { ascending: false });

      if (error) {
        throw error;
      }
      if (data) {
        setCitizens(data);
        try {
          localStorage.setItem('pransetu_cached_citizens', JSON.stringify(data));
        } catch {}
      }
    } catch (err: any) {
      if (citizens.length === 0) {
        setError(err.message || 'Failed to fetch citizen registry.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Better masking: keep the country code if it exists.
  const formatSecurePhone = (phone: string) => {
    if (!phone) return 'N/A';
    if (showPhoneNumbers) return phone;
    if (phone.startsWith('+')) {
      const parts = phone.split(' ');
      if (parts.length > 1) {
        const countryCode = parts[0];
        const numberPart = parts.slice(1).join('');
        return `${countryCode} ${'*'.repeat(Math.max(0, numberPart.length - 4))}${numberPart.slice(-4)}`;
      } else {
         // like +919876543210
         const countryCode = phone.substring(0, 3); // +91
         const numberPart = phone.substring(3);
         return `${countryCode} ${'*'.repeat(Math.max(0, numberPart.length - 4))}${numberPart.slice(-4)}`;
      }
    }
    return '*'.repeat(Math.max(0, phone.length - 4)) + phone.slice(-4);
  };


  return (
    <div className="flex-1 bg-background overflow-auto p-4 sm:p-6">
      <div className="max-w-[1600px] mx-auto space-y-6 animate-fade-up">
        <header className="glass-card rounded-2xl p-5 border border-outline-variant/40 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display text-on-surface tracking-tight">Citizen Registry</h1>
            <p className="text-on-surface-variant text-xs sm:text-sm mt-1">
              Real-time directory of {citizens.length} verified citizens synchronized with the PRANSETU network.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPhoneNumbers(!showPhoneNumbers)}
              className="flex items-center gap-2 px-3.5 py-2 bg-surface-container-high/80 border border-outline-variant/50 rounded-xl text-on-surface hover:bg-surface-bright transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">
                {showPhoneNumbers ? 'visibility_off' : 'visibility'}
              </span>
              <span className="text-xs font-semibold">{showPhoneNumbers ? 'Mask Phones' : 'Reveal Phones'}</span>
            </button>
            <button
              onClick={() => fetchCitizens(false)}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-md shadow-primary/20"
            >
              <span className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>
                refresh
              </span>
              <span className="text-xs font-semibold">Refresh</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="p-4 bg-error/10 border border-error/30 rounded-2xl flex items-start gap-3">
            <span className="material-symbols-outlined text-error">error</span>
            <div className="text-sm text-on-surface">
              <strong>Error Loading Registry:</strong> {error}
            </div>
          </div>
        )}

        <div className="glass-card border border-outline-variant/30 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low/80 border-b border-outline-variant/30 text-[10px] font-mono text-on-surface-variant uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-semibold">Citizen Name</th>
                  <th className="py-3.5 px-4 font-semibold">Verified Phone</th>
                  <th className="py-3.5 px-4 font-semibold">Device ID</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Registration Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20 text-sm text-on-surface">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-on-surface-variant">
                      <span className="material-symbols-outlined animate-spin text-[24px]">progress_activity</span>
                      <p className="mt-2 text-xs font-mono uppercase tracking-widest font-medium">Loading Citizens...</p>
                    </td>
                  </tr>
                ) : citizens.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[32px] mb-2 opacity-50">group_off</span>
                      <p>No citizens registered yet.</p>
                    </td>
                  </tr>
                ) : (
                  citizens.map((citizen) => (
                    <tr key={citizen.id} className="hover:bg-surface-container-high/40 transition-colors">
                      <td className="py-3.5 px-4 font-medium">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center font-bold text-xs">
                            {(citizen.full_name || 'C').charAt(0).toUpperCase()}
                          </div>
                          <span>{citizen.full_name || 'Verified Citizen'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs">
                        {formatSecurePhone(citizen.phone_number)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-on-surface-variant">
                        {citizen.device_id ? (
                          <span className="truncate max-w-[160px] inline-block" title={citizen.device_id}>
                            {citizen.device_id}
                          </span>
                        ) : (
                          'N/A'
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-on-surface-variant">
                        {new Date(citizen.registered_at).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
