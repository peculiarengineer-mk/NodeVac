import React, { useState, useEffect } from 'react';
import { 
  Button, Card, Modal, Input, List, Tabs, Alert,
  SkeletonLoader, TableSkeleton, CardSkeleton, LoadingOverlay, 
  ProgressIndicator, EmptyState 
} from './components';
import { NoScansYetEmptyState, NoResultsFoundEmptyState } from './features/scanner/components/ScannerEmptyStates';
import { EmptyDeletionQueueState } from './features/deletion/components/DeletionEmptyStates';
import { NoBackupsEmptyState } from './features/persistence/components/PersistenceEmptyStates';
import './styles/globals.css';

function Demo() {
  const [modalOpen, setModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [alertVisible, setAlertVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showOverlay, setShowOverlay] = useState(false);

  // Simulate progress for demo
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => (prev >= 100 ? 0 : prev + 5));
    }, 200);
    return () => clearInterval(interval);
  }, []);
  
  const listItems = [
    {
      id: 1,
      primary: 'Item 1',
      secondary: 'This is the first item',
      icon: <div className="w-10 h-10 bg-blue-500 rounded-full" />,
      action: <Button size="sm" variant="ghost">Action</Button>
    },
    {
      id: 2,
      primary: 'Item 2',
      secondary: 'This is the second item',
      icon: <div className="w-10 h-10 bg-green-500 rounded-full" />,
      action: <Button size="sm" variant="ghost">Action</Button>
    },
    {
      id: 3,
      primary: 'Item 3',
      secondary: 'This is the third item',
      icon: <div className="w-10 h-10 bg-purple-500 rounded-full" />,
      action: <Button size="sm" variant="ghost">Action</Button>
    }
  ];
  
  const tabs = [
    {
      id: 'overview',
      label: 'Overview',
      content: (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Overview Tab</h3>
          <p>This is the overview tab content. It demonstrates the tab component functionality.</p>
          <Card title="Statistics" subtitle="Last 30 days">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">1,234</div>
                <div className="text-sm text-gray-500">Total Users</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">567</div>
                <div className="text-sm text-gray-500">Active Sessions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">89%</div>
                <div className="text-sm text-gray-500">Success Rate</div>
              </div>
            </div>
          </Card>
        </div>
      )
    },
    {
      id: 'details',
      label: 'Details',
      content: (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Details Tab</h3>
          <List items={listItems} divided hoverable />
        </div>
      )
    },
    {
      id: 'settings',
      label: 'Settings',
      content: (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Settings Tab</h3>
          <div className="space-y-4 max-w-md">
            <Input
              label="Username"
              placeholder="Enter your username"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              placeholder="user@example.com"
              helperText="We'll never share your email with anyone else."
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
            />
          </div>
        </div>
      )
    },
    {
      id: 'loading',
      label: 'Loading States',
      content: (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4">Skeleton Loaders</h3>
            <div className="space-y-4">
              <SkeletonLoader width="60%" height="2rem" />
              <SkeletonLoader width="100%" height="1rem" lines={3} variant="text" />
              <div className="flex items-center space-x-4">
                <SkeletonLoader variant="circular" width="3rem" height="3rem" />
                <div className="space-y-2 flex-1">
                  <SkeletonLoader width="70%" height="1.25rem" />
                  <SkeletonLoader width="40%" height="1rem" />
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Progress Indicators</h3>
            <div className="space-y-4">
              <ProgressIndicator 
                value={progress} 
                label="Scanning files..." 
                color="primary"
              />
              <div className="flex space-x-8">
                <ProgressIndicator 
                  value={progress} 
                  variant="circular"
                  label="Backup"
                  color="primary"
                />
                <ProgressIndicator 
                  value={60} 
                  variant="ring"
                  label="CPU"
                  size="md"
                  color="success"
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Table Skeleton</h3>
            <TableSkeleton rows={4} columns={3} showHeader />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Loading Overlay</h3>
            <div className="flex gap-4">
              <Button 
                variant="primary" 
                onClick={() => setShowOverlay(true)}
              >
                Show Loading Overlay
              </Button>
              <Button 
                variant="secondary"
                loading={progress > 50 && progress < 80}
                loadingText="Processing..."
              >
                Button with Loading
              </Button>
            </div>
            <LoadingOverlay
              isVisible={showOverlay}
              message="Processing your request..."
              progress={progress}
              variant="spinner"
              onCancel={() => setShowOverlay(false)}
            />
          </div>
        </div>
      )
    },
    {
      id: 'empty-states',
      label: 'Empty States',
      content: (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4">Basic Empty States</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <EmptyState
                illustration="search"
                title="No results found"
                description="Try adjusting your search criteria"
                size="md"
                actions={<Button variant="primary">Clear Search</Button>}
              />
              <EmptyState
                illustration="folder"
                title="No files"
                description="This folder is empty"
                actions={
                  <div className="flex gap-2">
                    <Button variant="primary">Upload Files</Button>
                    <Button variant="secondary">Create Folder</Button>
                  </div>
                }
              />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Feature Empty States</h3>
            <div className="space-y-4">
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                <NoScansYetEmptyState />
              </div>
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                <EmptyDeletionQueueState />
              </div>
            </div>
          </div>
        </div>
      )
    }
  ];
  
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Renderer UI Agent - React Components Demo</h1>
        
        {alertVisible && (
          <Alert
            type="info"
            title="Welcome!"
            message="This is a demonstration of the React-based UI components for the Renderer UI Agent."
            dismissible
            onDismiss={() => setAlertVisible(false)}
            className="mb-6"
          />
        )}
        
        <div className="space-y-8">
          <Card title="Button Components" subtitle="Various button styles and states">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="ghost">Ghost</Button>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <Button loading>Loading</Button>
                <Button disabled>Disabled</Button>
                <Button
                  icon={
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  }
                >
                  With Icon
                </Button>
              </div>
            </div>
          </Card>
          
          <Card title="Modal Component" subtitle="Interactive modal dialog">
            <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
            
            <Modal
              isOpen={modalOpen}
              onClose={() => setModalOpen(false)}
              title="Example Modal"
              footer={
                <div className="flex justify-end gap-3">
                  <Button variant="ghost" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={() => setModalOpen(false)}>
                    Confirm
                  </Button>
                </div>
              }
            >
              <p>This is an example modal dialog. It can contain any content and has customizable footer actions.</p>
              <div className="mt-4">
                <Input
                  label="Modal Input"
                  placeholder="Type something..."
                />
              </div>
            </Modal>
          </Card>
          
          <Card title="Alert Components" subtitle="Different alert types">
            <div className="space-y-3">
              <Alert type="success" message="Success! Your operation completed successfully." />
              <Alert type="warning" title="Warning" message="Please review your input before proceeding." />
              <Alert type="error" title="Error" message="An error occurred while processing your request." />
            </div>
          </Card>
          
          <Card title="Tabs Component" subtitle="Tab navigation interface">
            <Tabs tabs={tabs} defaultTab="overview" />
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Demo;