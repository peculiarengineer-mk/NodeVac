import React from 'react';

interface ListItem {
  id: string | number;
  primary: React.ReactNode;
  secondary?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onClick?: () => void;
}

interface ListProps {
  items: ListItem[];
  divided?: boolean;
  hoverable?: boolean;
  className?: string;
}

export const List: React.FC<ListProps> = ({
  items,
  divided = false,
  hoverable = false,
  className = ''
}) => {
  return (
    <ul className={`${className}`}>
      {items.map((item, index) => (
        <li
          key={item.id}
          className={`
            flex items-center px-4 py-3
            ${hoverable ? 'hover:bg-gray-50 cursor-pointer' : ''}
            ${divided && index < items.length - 1 ? 'border-b border-gray-200' : ''}
          `}
          onClick={item.onClick}
        >
          {item.icon && (
            <div className="flex-shrink-0 mr-3">
              {item.icon}
            </div>
          )}
          
          <div className="flex-grow">
            <div className="text-sm font-medium text-gray-900">
              {item.primary}
            </div>
            {item.secondary && (
              <div className="text-sm text-gray-500">
                {item.secondary}
              </div>
            )}
          </div>
          
          {item.action && (
            <div className="flex-shrink-0 ml-3">
              {item.action}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};