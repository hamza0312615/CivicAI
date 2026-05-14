'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/components/Skeleton';
import Link from 'next/link';
import { format, differenceInHours } from 'date-fns';

export default function QueuePage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQueue();
  }, []);

  const fetchQueue = async () => {
    // Fetch unresolved complaints
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .neq('status', 'resolved');

    if (data) {
      // Priority Logic
      // Score = (urgency_weight * 1000) + (report_count * 10) + (age_hours)
      const weights: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

      const scored = data.map(c => {
        const ageHours = differenceInHours(new Date(), new Date(c.created_at));
        const uWeight = weights[c.urgency || 'LOW'] || 1;
        const score = (uWeight * 1000) + ((c.report_count || 1) * 10) + ageHours;

        // Auto-flag if CRITICAL untouched 2+ hours
        const isUntouchedCritical = c.urgency === 'CRITICAL' && c.status === 'new' && ageHours >= 2;

        return { ...c, score, ageHours, isUntouchedCritical };
      });

      scored.sort((a, b) => b.score - a.score);
      setComplaints(scored);
    }
    setLoading(false);
  };

  if (loading) return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden p-6 space-y-4">
        {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Priority Action Queue</h1>
        <button onClick={fetchQueue} className="text-sm bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded hover:bg-gray-300 dark:hover:bg-gray-600">
          Refresh
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority Score</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ticket</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Urgency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reports</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {complaints.map((c) => (
                <tr
                  key={c.id}
                  className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${c.isUntouchedCritical ? 'animate-pulse bg-red-50 dark:bg-red-900/20' : ''}`}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-bold text-gray-500">
                    {c.score}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <Link href={`/admin/complaint/${c.id}`} className="text-blue-600 font-medium hover:underline">
                        {c.ticket_id}
                      </Link>
                      <span className="text-xs text-gray-500 capitalize">{c.status.replace('_', ' ')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium">{c.department}</div>
                    <div className="text-xs text-gray-500 truncate max-w-xs">{c.summary || c.cleaned_text}</div>
                    {c.isUntouchedCritical && (
                      <div className="text-xs text-red-600 mt-1 flex items-center">
                        <AlertTriangle className="h-3 w-3 mr-1"/> CRITICAL & Untouched (2h+)
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full font-bold
                      ${c.urgency === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                        c.urgency === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                        c.urgency === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'}`}>
                      {c.urgency}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-bold">
                    {c.report_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {c.ageHours}h
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <Link href={`/admin/complaint/${c.id}`} className="text-blue-600 hover:text-blue-900 border border-blue-600 rounded px-3 py-1">
                      Review
                    </Link>
                  </td>
                </tr>
              ))}

              {complaints.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No active complaints in the queue.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
