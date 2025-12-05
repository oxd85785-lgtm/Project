import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { User } from '../types';

interface ChartsProps {
  user: User;
}

export const StudyCharts: React.FC<ChartsProps> = ({ user }) => {
  // Aggregate data for charts
  const sessionsByDate = user.studySessions.reduce((acc, session) => {
    const date = new Date(session.date).toLocaleDateString('ar-EG');
    acc[date] = (acc[date] || 0) + session.hours;
    return acc;
  }, {} as Record<string, number>);

  const lineData = Object.keys(sessionsByDate).map(date => ({
    name: date,
    hours: sessionsByDate[date]
  })).slice(-7); // Last 7 entries

  const subjectsHours = user.studySessions.reduce((acc, session) => {
    acc[session.subject] = (acc[session.subject] || 0) + session.hours;
    return acc;
  }, {} as Record<string, number>);

  const barData = Object.keys(subjectsHours).map(subj => ({
    subject: subj,
    hours: subjectsHours[subj]
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100">
        <h3 className="text-lg font-bold mb-4 text-indigo-800">ساعات المذاكرة (آخر 7 أيام)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="hours" stroke="#8884d8" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100">
        <h3 className="text-lg font-bold mb-4 text-indigo-800">أكثر المواد مذاكرة</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="subject" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="hours" fill="#82ca9d" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
