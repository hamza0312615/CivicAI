'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from 'recharts';
import { Skeleton } from '@/components/Skeleton';
import Link from 'next/link';
import { format, subDays, isAfter, startOfDay, startOfWeek, startOfMonth } from 'date-fns';

const COLORS = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e',
};

export default function AdminDashboard() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Table filters
  const [filterDept, setFilterDept] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) setComplaints(data);
    setLoading(false);
  };

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    </div>
  );

  const now = new Date();

  // Stats calculations
  const totalToday = complaints.filter(c => isAfter(new Date(c.created_at), startOfDay(now))).length;
  const totalWeek = complaints.filter(c => isAfter(new Date(c.created_at), startOfWeek(now))).length;
  const totalMonth = complaints.filter(c => isAfter(new Date(c.created_at), startOfMonth(now))).length;

  // Chart data: Dept & Urgency
  const deptCount: Record<string, number> = {};
  const urgencyCount: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };

  complaints.forEach(c => {
    if (c.department) deptCount[c.department] = (deptCount[c.department] || 0) + 1;
    if (c.urgency) urgencyCount[c.urgency as keyof typeof urgencyCount] = (urgencyCount[c.urgency as keyof typeof urgencyCount] || 0) + 1;
  });

  const deptData = Object.entries(deptCount).map(([name, count]) => ({ name, count }));
  const urgencyData = Object.entries(urgencyCount).map(([name, value]) => ({ name, value })).filter(d => d.value > 0);

  // Chart data: 30-day Trend
  const trendDataMap: Record<string, number> = {};
  for(let i=29; i>=0; i--) {
      trendDataMap[format(subDays(now, i), 'MMM dd')] = 0;
  }
  complaints.forEach(c => {
      const day = format(new Date(c.created_at), 'MMM dd');
      if (trendDataMap[day] !== undefined) {
          trendDataMap[day]++;
      }
  });
  const trendData = Object.entries(trendDataMap).map(([date, count]) => ({ date, count }));

  // Filtered Table Data
  const filteredComplaints = complaints.filter(c => {
      const matchDept = filterDept ? c.department === filterDept : true;
      const matchUrgency = filterUrgency ? c.urgency === filterUrgency : true;
      const matchStatus = filterStatus ? c.status === filterStatus : true;
      const matchSearch = search ?
        (c.ticket_id.toLowerCase().includes(search.toLowerCase()) ||
         c.summary?.toLowerCase().includes(search.toLowerCase()) ||
         c.location?.toLowerCase().includes(search.toLowerCase()))
        : true;

      return matchDept && matchUrgency && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Overview</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border-l-4 border-blue-500">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Today</p>
          <p className="text-3xl font-bold">{totalToday}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border-l-4 border-purple-500">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total This Week</p>
          <p className="text-3xl font-bold">{totalWeek}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border-l-4 border-indigo-500">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total This Month</p>
          <p className="text-3xl font-bold">{totalMonth}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* 30 Day Trend */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-800 p-6 rounded-lg shadow h-80">
          <h2 className="text-lg font-semibold mb-4">30-Day Volume Trend</h2>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2}/>
              <XAxis dataKey="date" stroke="#8884d8" fontSize={12} />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-lg shadow h-80">
          <h2 className="text-lg font-semibold mb-4">By Department</h2>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptData}>
              <XAxis dataKey="name" stroke="#8884d8" fontSize={12} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow h-80 flex flex-col">
          <h2 className="text-lg font-semibold mb-4">By Urgency</h2>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={urgencyData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label>
                  {urgencyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#8884d8'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filterable Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 space-y-4">
          <h2 className="text-lg font-semibold">Complaint Database</h2>

          <div className="flex flex-wrap gap-4">
              <input
                  type="text"
                  placeholder="Search Ticket, Summary, or Location..."
                  className="p-2 border rounded text-sm dark:bg-gray-900 dark:border-gray-700 flex-1 min-w-[200px]"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
              />
              <select className="p-2 border rounded text-sm dark:bg-gray-900 dark:border-gray-700" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                  <option value="">All Departments</option>
                  {['Roads', 'Water', 'Electricity', 'Sanitation', 'Traffic', 'Safety', 'Noise', 'Emergency', 'Other'].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <select className="p-2 border rounded text-sm dark:bg-gray-900 dark:border-gray-700" value={filterUrgency} onChange={e => setFilterUrgency(e.target.value)}>
                  <option value="">All Urgencies</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
              </select>
              <select className="p-2 border rounded text-sm dark:bg-gray-900 dark:border-gray-700" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                  <option value="">All Statuses</option>
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="escalated">Escalated</option>
                  <option value="resolved">Resolved</option>
              </select>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900/50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ticket</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Urgency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dept</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredComplaints.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link href={`/admin/complaint/${c.id}`} className="text-blue-600 hover:underline">
                      {c.ticket_id}
                    </Link>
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{c.department}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm capitalize">{c.status.replace('_', ' ')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(c.created_at), 'MMM d, h:mm a')}
                  </td>
                </tr>
              ))}
              {filteredComplaints.length === 0 && (
                  <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-gray-500">No matching complaints found.</td>
                  </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
