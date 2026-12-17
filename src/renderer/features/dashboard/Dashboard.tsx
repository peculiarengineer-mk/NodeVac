import React from 'react';
import { 
  FolderOpenIcon, 
  TrashIcon, 
  ServerIcon,
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

export const Dashboard: React.FC = () => {
  const stats = [
    { 
      id: 'scanned',
      label: 'Files Scanned', 
      value: '12,543', 
      change: '+12%',
      icon: FolderOpenIcon,
      color: 'primary'
    },
    { 
      id: 'deleted',
      label: 'Files Deleted', 
      value: '3,721', 
      change: '+5%',
      icon: TrashIcon,
      color: 'danger'
    },
    { 
      id: 'saved',
      label: 'Space Saved', 
      value: '45.2 GB', 
      change: '+18%',
      icon: ServerIcon,
      color: 'success'
    },
    { 
      id: 'sessions',
      label: 'Sessions', 
      value: '156', 
      change: '+8%',
      icon: ChartBarIcon,
      color: 'warning'
    }
  ];

  const recentActivity = [
    { id: 1, action: 'Scan completed', path: '/Users/Documents', time: '2 minutes ago', status: 'success' },
    { id: 2, action: 'Files deleted', path: '/Downloads/temp', time: '15 minutes ago', status: 'warning' },
    { id: 3, action: 'Backup created', path: '/NodeVac/backups', time: '1 hour ago', status: 'info' },
    { id: 4, action: 'Scan started', path: '/Users/Pictures', time: '2 hours ago', status: 'info' },
    { id: 5, action: 'Settings updated', path: 'Configuration', time: '3 hours ago', status: 'success' }
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-gray-500">Welcome back! Here's an overview of your NodeVac activity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-green-600 mt-1">{stat.change} from last week</p>
                </div>
                <div className={`p-3 rounded-lg bg-${stat.color === 'primary' ? 'blue' : stat.color === 'danger' ? 'red' : stat.color === 'success' ? 'green' : 'yellow'}-100`}>
                  <Icon className="w-6 h-6 text-gray-600" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Scan Activity</h2>
          </div>
          <div className="card-body">
            <div className="h-48 flex items-center justify-center">
              <ChartBarIcon className="w-12 h-12 text-gray-300" />
              <span className="ml-2 text-gray-400">Chart visualization coming soon</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Storage Trends</h2>
          </div>
          <div className="card-body">
            <div className="h-48 flex items-center justify-center">
              <ChartBarIcon className="w-12 h-12 text-gray-300" />
              <span className="ml-2 text-gray-400">Chart visualization coming soon</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Activity</h2>
        </div>
        <div className="card-body p-0">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Location</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map(activity => (
                  <tr key={activity.id}>
                    <td className="font-medium">{activity.action}</td>
                    <td className="text-gray-500">{activity.path}</td>
                    <td className="text-gray-500">
                      <div className="flex items-center gap-1">
                        <ClockIcon className="w-4 h-4" />
                        {activity.time}
                      </div>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
                        ${activity.status === 'success' ? 'bg-green-100 text-green-700' :
                          activity.status === 'warning' ? 'bg-yellow-100 text-yellow-700' :
                          activity.status === 'danger' ? 'bg-red-100 text-red-700' :
                          'bg-blue-100 text-blue-700'}`}>
                        {activity.status === 'success' && <CheckCircleIcon className="w-3 h-3" />}
                        {activity.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <button className="btn btn-primary w-full">
          <FolderOpenIcon className="w-5 h-5" />
          Start New Scan
        </button>
        <button className="btn btn-secondary w-full">
          <ServerIcon className="w-5 h-5" />
          View Sessions
        </button>
        <button className="btn btn-secondary w-full">
          <TrashIcon className="w-5 h-5" />
          Deletion Queue
        </button>
      </div>
    </div>
  );
};