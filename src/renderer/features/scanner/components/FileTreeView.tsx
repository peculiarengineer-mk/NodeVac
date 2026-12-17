import React, { useState, useMemo } from 'react';
import { ChevronRightIcon, ChevronDownIcon, FolderIcon, DocumentIcon } from '@heroicons/react/24/outline';
import { ScanResult } from '../types';

interface FileTreeViewProps {
  results: ScanResult[];
  selectedItems: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
}

interface TreeNode {
  path: string;
  name: string;
  isDirectory: boolean;
  children: TreeNode[];
  size?: number;
  result?: ScanResult;
}

export const FileTreeView: React.FC<FileTreeViewProps> = ({ 
  results, 
  selectedItems, 
  onSelectionChange 
}) => {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const tree = useMemo(() => {
    const root: TreeNode = {
      path: '/',
      name: 'Root',
      isDirectory: true,
      children: []
    };

    const nodeMap = new Map<string, TreeNode>();
    nodeMap.set('/', root);

    // Sort results by path to ensure parents come before children
    const sorted = [...results].sort((a, b) => a.path.localeCompare(b.path));

    for (const result of sorted) {
      const parts = result.path.split('/').filter(Boolean);
      let currentPath = '';
      let parent = root;

      for (let i = 0; i < parts.length; i++) {
        currentPath += '/' + parts[i];
        
        if (!nodeMap.has(currentPath)) {
          const isLast = i === parts.length - 1;
          const node: TreeNode = {
            path: currentPath,
            name: parts[i],
            isDirectory: isLast ? result.isDirectory : true,
            children: [],
            size: isLast ? result.size : undefined,
            result: isLast ? result : undefined
          };
          
          parent.children.push(node);
          nodeMap.set(currentPath, node);
        }
        
        parent = nodeMap.get(currentPath)!;
      }
    }

    return root;
  }, [results]);

  const toggleExpanded = (path: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedNodes(newExpanded);
  };

  const toggleSelection = (path: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(path)) {
      newSelection.delete(path);
    } else {
      newSelection.add(path);
    }
    onSelectionChange(newSelection);
  };

  const renderNode = (node: TreeNode, depth: number = 0): JSX.Element => {
    const isExpanded = expandedNodes.has(node.path);
    const isSelected = selectedItems.has(node.path);
    const hasChildren = node.children.length > 0;

    return (
      <div key={node.path}>
        <div
          className={`flex items-center py-1 px-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer ${
            isSelected ? 'bg-blue-100 dark:bg-blue-900' : ''
          }`}
          style={{ paddingLeft: `${depth * 20 + 8}px` }}
          onClick={() => node.result && toggleSelection(node.path)}
        >
          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpanded(node.path);
              }}
              className="mr-1"
            >
              {isExpanded ? (
                <ChevronDownIcon className="w-4 h-4" />
              ) : (
                <ChevronRightIcon className="w-4 h-4" />
              )}
            </button>
          )}
          {!hasChildren && <span className="w-5" />}
          
          {node.isDirectory ? (
            <FolderIcon className="w-4 h-4 mr-2 text-yellow-600" />
          ) : (
            <DocumentIcon className="w-4 h-4 mr-2 text-gray-400" />
          )}
          
          <span className="flex-1 text-sm text-gray-900 dark:text-white">
            {node.name}
          </span>
          
          {node.size !== undefined && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {formatFileSize(node.size)}
            </span>
          )}
        </div>
        
        {isExpanded && hasChildren && (
          <div>
            {node.children.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full overflow-auto">
      {tree.children.map(child => renderNode(child))}
    </div>
  );
};

function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}