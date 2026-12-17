import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { 
  FolderIcon, 
  DocumentIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

interface DataNode {
  key: string;
  value: any;
  type: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  children?: DataNode[];
  path: string;
}

export const DataExplorer: React.FC = () => {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  const getData = (): DataNode[] => {
    const stores = ['scanner-store', 'deletion-store', 'persistence-store'];
    const nodes: DataNode[] = [];

    for (const store of stores) {
      const data = localStorage.getItem(store);
      if (data) {
        try {
          const parsed = JSON.parse(data);
          nodes.push(createNode(store, parsed, store));
        } catch (error) {
          nodes.push({
            key: store,
            value: data,
            type: 'string',
            path: store
          });
        }
      }
    }

    return nodes;
  };

  const createNode = (key: string, value: any, path: string): DataNode => {
    const type = Array.isArray(value) ? 'array' : 
                 value === null ? 'null' :
                 typeof value as DataNode['type'];

    const node: DataNode = {
      key,
      value,
      type,
      path
    };

    if (type === 'object' && value !== null) {
      node.children = Object.entries(value).map(([k, v]) => 
        createNode(k, v, `${path}.${k}`)
      );
    } else if (type === 'array') {
      node.children = value.map((v: any, i: number) => 
        createNode(`[${i}]`, v, `${path}[${i}]`)
      );
    }

    return node;
  };

  const toggleExpand = (path: string) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedPaths(newExpanded);
  };

  const filterNodes = (nodes: DataNode[], term: string): DataNode[] => {
    if (!term) return nodes;
    
    return nodes.filter(node => {
      const matchesSearch = node.key.toLowerCase().includes(term.toLowerCase()) ||
                           (typeof node.value === 'string' && 
                            node.value.toLowerCase().includes(term.toLowerCase()));
      
      if (matchesSearch) return true;
      
      if (node.children) {
        const filteredChildren = filterNodes(node.children, term);
        if (filteredChildren.length > 0) {
          node.children = filteredChildren;
          return true;
        }
      }
      
      return false;
    });
  };

  const renderNode = (node: DataNode, depth: number = 0) => {
    const isExpanded = expandedPaths.has(node.path);
    const hasChildren = node.children && node.children.length > 0;
    const isSelected = selectedPath === node.path;

    return (
      <div key={node.path} className="data-node">
        <div 
          className={`node-content ${isSelected ? 'selected' : ''}`}
          style={{ paddingLeft: `${depth * 20}px` }}
          onClick={() => {
            if (hasChildren) toggleExpand(node.path);
            setSelectedPath(node.path);
          }}
        >
          {hasChildren && (
            <button className="expand-button">
              {isExpanded ? (
                <ChevronDownIcon className="w-4 h-4" />
              ) : (
                <ChevronRightIcon className="w-4 h-4" />
              )}
            </button>
          )}
          
          <div className="node-icon">
            {hasChildren ? (
              <FolderIcon className="w-4 h-4 text-yellow-500" />
            ) : (
              <DocumentIcon className="w-4 h-4 text-gray-400" />
            )}
          </div>

          <span className="node-key">{node.key}</span>
          
          {!hasChildren && (
            <>
              <span className="node-separator">:</span>
              <span className={`node-value type-${node.type}`}>
                {node.type === 'string' ? `"${node.value}"` :
                 node.type === 'null' ? 'null' :
                 String(node.value)}
              </span>
            </>
          )}
          
          <span className="node-type">{node.type}</span>
        </div>

        {hasChildren && isExpanded && (
          <div className="node-children">
            {node.children!.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const data = getData();
  const filteredData = filterNodes(data, searchTerm);

  return (
    <div className="data-explorer">
      <Card>
        <div className="explorer-header">
          <div className="search-box">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search data..."
              className="search-input"
            />
          </div>

          <div className="explorer-actions">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setExpandedPaths(new Set())}
            >
              Collapse All
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const allPaths = new Set<string>();
                const collectPaths = (nodes: DataNode[]) => {
                  nodes.forEach(node => {
                    if (node.children) {
                      allPaths.add(node.path);
                      collectPaths(node.children);
                    }
                  });
                };
                collectPaths(data);
                setExpandedPaths(allPaths);
              }}
            >
              Expand All
            </Button>
          </div>
        </div>

        <div className="explorer-content">
          {filteredData.length === 0 ? (
            <div className="empty-state">
              <DocumentIcon className="w-12 h-12 text-gray-400 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                {searchTerm ? 'No data matches your search' : 'No data available'}
              </p>
            </div>
          ) : (
            <div className="data-tree">
              {filteredData.map(node => renderNode(node))}
            </div>
          )}
        </div>

        {selectedPath && (
          <div className="path-display">
            <span className="path-label">Path:</span>
            <code className="path-value">{selectedPath}</code>
          </div>
        )}
      </Card>
    </div>
  );
};