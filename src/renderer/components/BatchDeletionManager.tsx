import React, { useState, useCallback, useMemo } from 'react';
import { formatBytes } from '../utils/format';
import {
  DeletionItem,
  DeletionSummary,
  DeletionAction,
  RiskLevel,
  ProjectContext
} from './types/deletion';

interface BatchSelection {
  id: string;
  name: string;
  items: DeletionItem[];
  totalSize: number;
  riskLevel: RiskLevel;
  canSkip: boolean;
  selected: boolean;
  confirmed: boolean;
}

interface BatchDeletionManagerProps {
  summary: DeletionSummary;
  onSelectionChange: (selections: BatchSelection[]) => void;
  onBatchConfirm: (selectedBatches: BatchSelection[], action: DeletionAction) => void;
  showBatchControls: boolean;
}

const BatchDeletionManager: React.FC<BatchDeletionManagerProps> = ({
  summary,
  onSelectionChange,
  onBatchConfirm,
  showBatchControls
}) => {
  const [batchSelections, setBatchSelections] = useState<BatchSelection[]>([]);
  const [groupByRisk, setGroupByRisk] = useState(true);
  const [showAdvancedBatch, setShowAdvancedBatch] = useState(false);
  const [batchAction, setBatchAction] = useState<'trash' | 'permanent'>('trash');

  // Generate batch selections based on grouping preferences
  const generateBatches = useCallback((): BatchSelection[] => {
    const batches: BatchSelection[] = [];

    if (groupByRisk) {
      // Group by risk level
      const riskGroups = {
        critical: summary.items.filter(item => item.riskReasons.some(reason => 
          reason.includes('system') || reason.includes('protected')
        )),
        high: summary.highRiskItems.filter(item => !item.riskReasons.some(reason => 
          reason.includes('system') || reason.includes('protected')
        )),
        medium: summary.largeItems.filter(item => !item.isHighRisk),
        low: summary.items.filter(item => 
          !item.isHighRisk && 
          !summary.largeItems.includes(item) &&
          !item.riskReasons.some(reason => reason.includes('system'))
        )
      };

      Object.entries(riskGroups).forEach(([level, items]) => {
        if (items.length > 0) {
          batches.push({
            id: `risk-${level}`,
            name: getRiskGroupName(level as RiskLevel),
            items,
            totalSize: items.reduce((sum, item) => sum + item.size, 0),
            riskLevel: level as RiskLevel,
            canSkip: level !== 'critical',
            selected: level !== 'critical', // Auto-deselect critical items
            confirmed: false
          });
        }
      });
    } else {
      // Group by project
      const projectGroups = new Map<string, DeletionItem[]>();
      const ungroupedItems: DeletionItem[] = [];

      summary.items.forEach(item => {
        const project = summary.projectContexts.find(p => 
          item.path.startsWith(p.path)
        );
        
        if (project) {
          if (!projectGroups.has(project.name)) {
            projectGroups.set(project.name, []);
          }
          projectGroups.get(project.name)!.push(item);
        } else {
          ungroupedItems.push(item);
        }
      });

      // Add project-based batches
      projectGroups.forEach((items, projectName) => {
        const project = summary.projectContexts.find(p => p.name === projectName)!;
        const hasHighRisk = items.some(item => item.isHighRisk);
        
        batches.push({
          id: `project-${projectName}`,
          name: `${projectName} (${project.type})`,
          items,
          totalSize: items.reduce((sum, item) => sum + item.size, 0),
          riskLevel: hasHighRisk ? 'high' : 'low',
          canSkip: true,
          selected: true,
          confirmed: false
        });
      });

      // Add ungrouped items batch
      if (ungroupedItems.length > 0) {
        batches.push({
          id: 'ungrouped',
          name: 'Other Items',
          items: ungroupedItems,
          totalSize: ungroupedItems.reduce((sum, item) => sum + item.size, 0),
          riskLevel: ungroupedItems.some(item => item.isHighRisk) ? 'high' : 'medium',
          canSkip: true,
          selected: true,
          confirmed: false
        });
      }
    }

    return batches;
  }, [summary, groupByRisk]);

  // Update batches when summary or grouping changes
  React.useEffect(() => {
    const newBatches = generateBatches();
    setBatchSelections(newBatches);
    onSelectionChange(newBatches);
  }, [generateBatches, onSelectionChange]);

  const toggleBatchSelection = useCallback((batchId: string) => {
    setBatchSelections(prev => {
      const updated = prev.map(batch => 
        batch.id === batchId && batch.canSkip
          ? { ...batch, selected: !batch.selected, confirmed: false }
          : batch
      );
      onSelectionChange(updated);
      return updated;
    });
  }, [onSelectionChange]);

  const toggleBatchConfirmation = useCallback((batchId: string) => {
    setBatchSelections(prev => 
      prev.map(batch => 
        batch.id === batchId
          ? { ...batch, confirmed: !batch.confirmed }
          : batch
      )
    );
  }, []);

  const selectAllBatches = useCallback(() => {
    setBatchSelections(prev => {
      const updated = prev.map(batch => ({ 
        ...batch, 
        selected: batch.canSkip ? true : batch.selected 
      }));
      onSelectionChange(updated);
      return updated;
    });
  }, [onSelectionChange]);

  const deselectAllBatches = useCallback(() => {
    setBatchSelections(prev => {
      const updated = prev.map(batch => ({ 
        ...batch, 
        selected: batch.canSkip ? false : batch.selected 
      }));
      onSelectionChange(updated);
      return updated;
    });
  }, [onSelectionChange]);

  const handleBatchConfirm = useCallback(() => {
    const selectedBatches = batchSelections.filter(batch => batch.selected);
    const action: DeletionAction = {
      type: batchAction,
      confirmed: true,
      skipSimilar: false,
      createBackup: false,
      timestamp: new Date()
    };
    onBatchConfirm(selectedBatches, action);
  }, [batchSelections, batchAction, onBatchConfirm]);

  const selectedBatches = useMemo(() => 
    batchSelections.filter(batch => batch.selected), 
    [batchSelections]
  );

  const totalSelectedSize = useMemo(() => 
    selectedBatches.reduce((sum, batch) => sum + batch.totalSize, 0),
    [selectedBatches]
  );

  const totalSelectedItems = useMemo(() => 
    selectedBatches.reduce((sum, batch) => sum + batch.items.length, 0),
    [selectedBatches]
  );

  const canProceed = useMemo(() => {
    if (selectedBatches.length === 0) return false;
    
    const criticalBatches = selectedBatches.filter(batch => 
      batch.riskLevel === 'critical'
    );
    
    const highRiskBatches = selectedBatches.filter(batch => 
      batch.riskLevel === 'high'
    );

    // Critical batches must be confirmed
    if (criticalBatches.some(batch => !batch.confirmed)) return false;
    
    // High risk batches must be confirmed for permanent deletion
    if (batchAction === 'permanent' && highRiskBatches.some(batch => !batch.confirmed)) return false;

    return true;
  }, [selectedBatches, batchAction]);

  if (!showBatchControls) return null;

  return (
    <div className="border-t border-gray-200 pt-6 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Batch Operations</h3>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setGroupByRisk(!groupByRisk)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Group by {groupByRisk ? 'Project' : 'Risk Level'}
          </button>
          <button
            onClick={() => setShowAdvancedBatch(!showAdvancedBatch)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            {showAdvancedBatch ? 'Simple' : 'Advanced'} View
          </button>
        </div>
      </div>

      {/* Batch Summary */}
      <div className="bg-gray-50 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-lg font-bold text-gray-900">{selectedBatches.length}</div>
            <div className="text-sm text-gray-500">Selected batches</div>
          </div>
          <div>
            <div className="text-lg font-bold text-gray-900">{totalSelectedItems}</div>
            <div className="text-sm text-gray-500">Total items</div>
          </div>
          <div>
            <div className="text-lg font-bold text-gray-900">{formatBytes(totalSelectedSize)}</div>
            <div className="text-sm text-gray-500">Total size</div>
          </div>
        </div>
      </div>

      {/* Batch Controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <button
            onClick={selectAllBatches}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Select All
          </button>
          <span className="text-gray-400">|</span>
          <button
            onClick={deselectAllBatches}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Deselect All
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">Action:</span>
          <select
            value={batchAction}
            onChange={(e) => setBatchAction(e.target.value as 'trash' | 'permanent')}
            className="text-sm border-gray-300 rounded-md"
          >
            <option value="trash">Move to Trash</option>
            <option value="permanent">Delete Permanently</option>
          </select>
        </div>
      </div>

      {/* Batch List */}
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {batchSelections.map(batch => (
          <BatchSelectionCard
            key={batch.id}
            batch={batch}
            showAdvanced={showAdvancedBatch}
            onToggleSelection={() => toggleBatchSelection(batch.id)}
            onToggleConfirmation={() => toggleBatchConfirmation(batch.id)}
            batchAction={batchAction}
          />
        ))}
      </div>

      {/* Batch Action Button */}
      {selectedBatches.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {canProceed ? (
                `Ready to ${batchAction === 'trash' ? 'move to trash' : 'permanently delete'} ${totalSelectedItems} items`
              ) : (
                'Confirm high-risk batches to proceed'
              )}
            </div>
            <button
              onClick={handleBatchConfirm}
              disabled={!canProceed}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                canProceed
                  ? batchAction === 'trash'
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              {batchAction === 'trash' ? 'Move Selected to Trash' : 'Delete Selected Permanently'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface BatchSelectionCardProps {
  batch: BatchSelection;
  showAdvanced: boolean;
  onToggleSelection: () => void;
  onToggleConfirmation: () => void;
  batchAction: 'trash' | 'permanent';
}

const BatchSelectionCard: React.FC<BatchSelectionCardProps> = ({
  batch,
  showAdvanced,
  onToggleSelection,
  onToggleConfirmation,
  batchAction
}) => {
  const requiresConfirmation = 
    batch.riskLevel === 'critical' || 
    (batch.riskLevel === 'high' && batchAction === 'permanent');

  const getRiskColor = (level: RiskLevel) => {
    const colors = {
      low: 'bg-green-100 text-green-800 border-green-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      high: 'bg-orange-100 text-orange-800 border-orange-200',
      critical: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[level];
  };

  return (
    <div className={`border rounded-lg p-4 ${
      batch.selected ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-white'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={batch.selected}
              onChange={onToggleSelection}
              disabled={!batch.canSkip}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 font-medium text-gray-900">{batch.name}</span>
          </label>
          
          <div className={`px-2 py-1 rounded text-xs font-medium border ${getRiskColor(batch.riskLevel)}`}>
            {batch.riskLevel.toUpperCase()} RISK
          </div>

          {!batch.canSkip && (
            <div className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-medium">
              REQUIRED
            </div>
          )}
        </div>

        <div className="text-sm text-gray-600">
          {batch.items.length} items • {formatBytes(batch.totalSize)}
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Files:</span>
              <span className="ml-2 font-medium">
                {batch.items.filter(item => item.type === 'file').length}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Directories:</span>
              <span className="ml-2 font-medium">
                {batch.items.filter(item => item.type === 'directory').length}
              </span>
            </div>
          </div>

          {batch.items.slice(0, 3).map((item, index) => (
            <div key={index} className="mt-2 text-sm text-gray-600">
              • {item.name} ({formatBytes(item.size)})
            </div>
          ))}
          
          {batch.items.length > 3 && (
            <div className="mt-1 text-sm text-gray-500">
              ... and {batch.items.length - 3} more items
            </div>
          )}
        </div>
      )}

      {requiresConfirmation && batch.selected && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <label className="flex items-start space-x-2">
            <input
              type="checkbox"
              checked={batch.confirmed}
              onChange={onToggleConfirmation}
              className="mt-1 rounded border-gray-300 text-red-600 focus:ring-red-500"
            />
            <span className="text-sm text-gray-700">
              <strong>I confirm deletion of this {batch.riskLevel}-risk batch</strong>
              {batch.riskLevel === 'critical' && (
                <div className="text-red-600 mt-1">
                  ⚠️ This batch contains critical items that may affect system stability
                </div>
              )}
            </span>
          </label>
        </div>
      )}
    </div>
  );
};

// Helper function
function getRiskGroupName(level: RiskLevel): string {
  const names = {
    low: 'Safe Items',
    medium: 'Medium Risk Items',
    high: 'High Risk Items',
    critical: 'Critical System Items'
  };
  return names[level];
}

export default BatchDeletionManager;