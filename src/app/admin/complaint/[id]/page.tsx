'use client';

import { useEffect, useState } from 'react';
import { ActivityLog } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/Skeleton';
import Link from 'next/link';
import toast, { Toaster } from 'react-hot-toast';
import { format } from 'date-fns';

export default function ComplaintDetail({ params }: { params: { id: string } }) {
  const [complaint, setComplaint] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [deptUpdate, setDeptUpdate] = useState('');
  const [note, setNote] = useState('');
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    fetchComplaint();
  }, [params.id]);

  const fetchComplaint = async () => {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .eq('id', params.id)
      .single();

    if (data) {
      // Fetch Activity Log
      const { data: logData } = await supabase.from('activity_log').select('*').eq('complaint_id', params.id).order('created_at', { ascending: false });
      if(logData) setActivityLogs(logData as ActivityLog[]);


      setComplaint(data);
      setStatusUpdate((data as any).status);
      setDeptUpdate((data as any).department || '');
    }
    setLoading(false);
  };

  const handleUpdate = async () => {
    const toastId = toast.loading('Updating complaint...');
    try {
      const updates: any = {
        status: statusUpdate,
        department: deptUpdate,
      };

      if (statusUpdate === 'resolved' && complaint.status !== 'resolved') {
        updates.resolved_at = new Date().toISOString();
      }

      // @ts-ignore
      const { error } = await supabase
        .from('complaints')
        .update(updates)
        .eq('id', params.id);

      if (error) throw error;

      // Add to activity log (simplified for demo, usually would have admin_id)
      const actionText = `Status: ${statusUpdate}, Dept: ${deptUpdate}`;

      // @ts-ignore
      await supabase.from('activity_log').insert({
        complaint_id: params.id,
        action: 'Updated details',
        note: note || actionText,
      });

      toast.success('Complaint updated successfully', { id: toastId });
      setNote('');
      fetchComplaint(); // Refresh
      // Re-fetch logs is handled by fetchComplaint
    } catch (error: any) {
      toast.error(error.message || 'Failed to update', { id: toastId });
    }
  };

  if (loading) return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center space-x-4">
        <Skeleton className="h-8 w-8" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Skeleton className="h-96 w-full" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    </div>
  );
  if (!complaint) return <div className="p-12 text-center">Complaint not found</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Toaster />
      <div className="flex items-center space-x-4">
        <Link href="/admin/queue" className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="text-2xl font-bold">Ticket #{complaint.ticket_id}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Col: Details */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold mb-1">{complaint.summary || 'No Summary'}</h2>
                <p className="text-sm text-gray-500">{complaint.location}</p>
              </div>
              <div className="flex space-x-2">
                <span className={`px-2 py-1 text-xs rounded-full font-bold
                  ${complaint.urgency === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                    complaint.urgency === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                    complaint.urgency === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'}`}>
                  {complaint.urgency}
                </span>
                <span className="bg-blue-100 text-blue-800 px-2 py-1 text-xs rounded-full font-bold">
                  {complaint.department}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-semibold mb-2">Original Submission (Messy)</h3>
              <p className="p-3 bg-gray-50 dark:bg-gray-900 rounded border text-sm whitespace-pre-wrap">
                {complaint.original_text}
              </p>
            </div>

            <div className="pt-4">
              <h3 className="text-sm font-semibold mb-2">AI Cleaned Version</h3>
              <p className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-100 rounded border border-blue-100 dark:border-blue-800 text-sm whitespace-pre-wrap">
                {complaint.cleaned_text}
              </p>
            </div>

            {complaint.action_suggestion && (
              <div className="pt-4">
                <h3 className="text-sm font-semibold mb-2">AI Suggested Action</h3>
                <p className="text-sm italic text-gray-700 dark:text-gray-300">"{complaint.action_suggestion}"</p>
              </div>
            )}

            {complaint.tags && complaint.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-4">
                {complaint.tags.map((tag: string, i: number) => (
                  <span key={i} className="px-2 py-1 bg-gray-200 dark:bg-gray-700 rounded text-xs">#{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Actions & Meta */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h3 className="text-lg font-bold mb-4">Metadata</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b pb-2 dark:border-gray-700">
                <span className="text-gray-500">Submitted</span>
                <span>{format(new Date(complaint.created_at), 'MMM d, h:mm a')}</span>
              </div>
              <div className="flex justify-between border-b pb-2 dark:border-gray-700">
                <span className="text-gray-500">Report Count</span>
                <span className="font-bold">{complaint.report_count}</span>
              </div>
              <div className="flex justify-between border-b pb-2 dark:border-gray-700">
                <span className="text-gray-500">Last Updated</span>
                <span>{format(new Date(complaint.updated_at), 'MMM d, h:mm a')}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h3 className="text-lg font-bold mb-4">Actions</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select
                  value={statusUpdate}
                  onChange={e => setStatusUpdate(e.target.value)}
                  className="w-full rounded border p-2 text-sm dark:bg-gray-900 dark:border-gray-700"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="escalated">Escalated</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Department</label>
                <select
                  value={deptUpdate}
                  onChange={e => setDeptUpdate(e.target.value)}
                  className="w-full rounded border p-2 text-sm dark:bg-gray-900 dark:border-gray-700"
                >
                  {['Roads', 'Water', 'Electricity', 'Sanitation', 'Traffic', 'Safety', 'Noise', 'Emergency', 'Other'].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Note (Internal)</label>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  rows={2}
                  className="w-full rounded border p-2 text-sm dark:bg-gray-900 dark:border-gray-700"
                  placeholder="Reason for change..."
                />
              </div>

              <button
                onClick={handleUpdate}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Log Timeline */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mt-6">
        <h3 className="text-lg font-bold mb-4">Activity Log</h3>
        <div className="space-y-4">
          {activityLogs.length === 0 ? (
            <p className="text-sm text-gray-500">No activity recorded yet.</p>
          ) : (
            <ul className="relative border-l border-gray-200 dark:border-gray-700 ml-3">
              {activityLogs.map((log) => (
                <li key={log.id} className="mb-6 ml-6">
                  <span className="absolute flex items-center justify-center w-3 h-3 bg-blue-100 rounded-full -left-1.5 ring-8 ring-white dark:ring-gray-800 dark:bg-blue-900"></span>
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">{log.action}</div>
                  <time className="block mb-1 text-xs font-normal leading-none text-gray-400 dark:text-gray-500">
                    {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}
                  </time>
                  {log.note && (
                    <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400 whitespace-pre-wrap">
                      {log.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

    </div>
  );
}
