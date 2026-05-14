'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, Search } from 'lucide-react';
import Link from 'next/link';

export default function TrackPage() {
  const [ticketId, setTicketId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [complaint, setComplaint] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketId.trim()) return;

    setIsLoading(true);
    setError('');
    setComplaint(null);

    try {
      const { data, error: dbError } = await supabase
        .from('complaints')
        .select('*')
        .eq('ticket_id', ticketId.trim())
        .single();

      if (dbError || !data) {
        setError('Ticket not found. Please check the ID and try again.');
      } else {
        setComplaint(data);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while searching.');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'resolved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'escalated': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 text-gray-900 dark:text-gray-100">
      <div className="max-w-xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-lg shadow">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Track Complaint</h1>
          <Link href="/" className="text-blue-500 hover:underline">Back Home</Link>
        </div>

        <form onSubmit={handleSearch} className="mb-8">
          <label htmlFor="ticket" className="block text-sm font-medium mb-2">Enter your Ticket ID</label>
          <div className="flex gap-2">
            <input
              type="text"
              id="ticket"
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
              className="flex-1 rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
              placeholder="e.g. TCK-1234"
            />
            <button
              type="submit"
              disabled={isLoading || !ticketId.trim()}
              className="flex items-center justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
        </form>

        {complaint && (
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 bg-gray-50 dark:bg-gray-800/50">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-lg font-bold">Ticket #{complaint.ticket_id}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Submitted on {new Date(complaint.created_at).toLocaleDateString()}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusColor(complaint.status)}`}>
                {complaint.status.replace('_', ' ')}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Department</h3>
                <p>{complaint.department || 'Unassigned'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Summary</h3>
                <p>{complaint.summary || complaint.cleaned_text || 'No description available.'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</h3>
                <p>{complaint.location}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Last Updated</h3>
                <p>{new Date(complaint.updated_at).toLocaleString()}</p>
              </div>

              {complaint.status !== 'resolved' && (
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-100 dark:border-blue-800">
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Estimated Resolution Time:</strong> 48-72 hours from submission.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
