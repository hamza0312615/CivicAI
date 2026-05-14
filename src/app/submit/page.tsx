'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import toast, { Toaster } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function SubmitPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setResult(null);

    const toastId = toast.loading('AI is analyzing your complaint...');

    try {
      // 1. Classify
      const classifyRes = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description }),
      });
      const classification = await classifyRes.json();

      if (classification.error) throw new Error(classification.error);

      // 2. Duplicate Check
      const dupRes = await fetch('/api/duplicate-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description, location, department: classification.department }),
      });
      const dupCheck = await dupRes.json();

      let finalTicketId;
      let finalStatus;

      if (dupCheck.is_duplicate && dupCheck.duplicate_ticket_id) {
        // Handle Duplicate securely via backend API to bypass RLS
        const mergeRes = await fetch('/api/merge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ticket_id: dupCheck.duplicate_ticket_id,
                new_complaint_text: description,
                location: location
            }),
        });

        const mergeData = await mergeRes.json();
        if (mergeData.error) throw new Error(mergeData.error);

        finalTicketId = dupCheck.duplicate_ticket_id;
        finalStatus = 'merged';

        toast.success(`Merged with existing ticket #${finalTicketId}`, { id: toastId });

      } else {
        // Handle New
        finalTicketId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
        const newComplaint = {
          ticket_id: finalTicketId,
          original_text: description,
          cleaned_text: classification.cleaned_text,
          urgency: classification.urgency,
          department: classification.department,
          summary: classification.summary || title,
          tags: classification.tags || [],
          action_suggestion: classification.action_suggestion,
          location: location,
        };

        const { error } = await supabase.from('complaints').insert(newComplaint);
        if (error) throw error;

        finalStatus = 'new';
        toast.success(`Ticket created: #${finalTicketId}`, { id: toastId });
      }

      setResult({
        ticketId: finalTicketId,
        status: finalStatus,
        classification,
        dupCheck
      });

      // Clear form on success
      setTitle('');
      setDescription('');
      setLocation('');

    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Something went wrong', { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 text-gray-900 dark:text-gray-100">
      <Toaster />
      <div className="max-w-xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-lg shadow">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Submit Complaint</h1>
          <Link href="/" className="text-blue-500 hover:underline">Back Home</Link>
        </div>

        {result ? (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200 rounded-md mb-6 border border-green-200 dark:border-green-800">
            <h3 className="font-bold text-lg mb-2">
              {result.status === 'merged' ? 'Added to Existing Issue' : 'Complaint Submitted Successfully!'}
            </h3>
            <p className="mb-2">Your Ticket ID is: <strong>{result.ticketId}</strong></p>
            <p className="mb-4">ETA: 48-72 hours based on priority.</p>

            <div className="bg-white/50 dark:bg-black/20 p-3 rounded text-sm mb-4">
              <p><strong>AI Analysis:</strong></p>
              <p>Urgency: <span className="font-semibold">{result.classification.urgency}</span></p>
              <p>Department: <span className="font-semibold">{result.classification.department}</span></p>
            </div>

            <button
              onClick={() => setResult(null)}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
            >
              Submit Another
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium">Title (Optional)</label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                placeholder="Brief summary"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium">Description *</label>
              <textarea
                id="description"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                placeholder="Please detail the issue..."
              />
            </div>

            <div>
              <label htmlFor="location" className="block text-sm font-medium">Location *</label>
              <input
                type="text"
                id="location"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
                placeholder="Address or nearest intersection"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                  Processing...
                </>
              ) : (
                'Submit Complaint'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
