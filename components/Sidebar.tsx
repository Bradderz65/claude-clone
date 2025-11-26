'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  MessageSquare,
  FolderOpen,
  Sparkles,
  Code,
  ChevronDown,
  ChevronUp,
  Trash2,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeft,
  Key,
  Check,
} from 'lucide-react';
import { Chat, Project } from '@/types';

interface SidebarProps {
  chats: Chat[];
  projects: Project[];
  currentChatId: string | null;
  userName: string;
  userPlan: string;
  onNewChat: () => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onOpenApiKeyModal: () => void;
  hasApiKey: boolean;
}

export default function Sidebar({
  chats,
  projects,
  currentChatId,
  userName,
  userPlan,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  isCollapsed,
  onToggleCollapse,
  onOpenApiKeyModal,
  hasApiKey,
}: SidebarProps) {
  const [expandedSections, setExpandedSections] = useState({
    chats: true,
    projects: false,
    artifacts: false,
    code: false,
  });
  const [hoveredChat, setHoveredChat] = useState<string | null>(null);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const menuItems = [
    { icon: MessageSquare, label: 'Chats', key: 'chats' as const, count: chats.length },
    { icon: FolderOpen, label: 'Projects', key: 'projects' as const, count: projects.length },
    { icon: Sparkles, label: 'Artifacts', key: 'artifacts' as const, count: 0 },
    { icon: Code, label: 'Code', key: 'code' as const, count: 0 },
  ];

  // Group chats by relative time
  const groupedChats = React.useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

    const groups: { label: string; chats: Chat[] }[] = [
      { label: 'Today', chats: [] },
      { label: 'Yesterday', chats: [] },
      { label: 'Previous 7 Days', chats: [] },
      { label: 'Older', chats: [] },
    ];

    chats.forEach(chat => {
      const chatDate = new Date(chat.updatedAt);
      if (chatDate >= today) {
        groups[0].chats.push(chat);
      } else if (chatDate >= yesterday) {
        groups[1].chats.push(chat);
      } else if (chatDate >= weekAgo) {
        groups[2].chats.push(chat);
      } else {
        groups[3].chats.push(chat);
      }
    });

    return groups.filter(g => g.chats.length > 0);
  }, [chats]);

  if (isCollapsed) {
    return (
      <motion.div
        initial={{ width: 240 }}
        animate={{ width: 60 }}
        className="h-full bg-claude-sidebar border-r border-claude-border flex flex-col"
      >
        <div className="p-3 flex justify-center">
          <button
            onClick={onToggleCollapse}
            className="p-2 rounded-lg hover:bg-claude-hover transition-colors"
          >
            <PanelLeft className="w-5 h-5 text-claude-text-muted" />
          </button>
        </div>
        <div className="p-3 flex justify-center">
          <button
            onClick={onNewChat}
            className="p-2 rounded-lg bg-claude-accent hover:bg-claude-accent/80 transition-colors"
          >
            <Plus className="w-5 h-5 text-white" />
          </button>
        </div>
        <div className="flex-1" />
        <div className="p-3 flex flex-col items-center gap-2">
          <button
            onClick={onOpenApiKeyModal}
            className={`p-2 rounded-lg transition-colors ${hasApiKey ? 'bg-green-500/20 text-green-400' : 'bg-claude-hover hover:bg-claude-input text-claude-text-muted'}`}
          >
            <Key className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium text-sm">
            {userName.charAt(0).toUpperCase()}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ width: 60 }}
      animate={{ width: 240 }}
      className="h-full bg-claude-sidebar border-r border-claude-border flex flex-col"
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-claude-text">Claude</h1>
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg hover:bg-claude-hover transition-colors"
        >
          <PanelLeftClose className="w-4 h-4 text-claude-text-muted" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3 mb-2">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-claude-hover hover:bg-claude-input transition-colors text-claude-text text-sm"
        >
          <Plus className="w-4 h-4 text-claude-accent" />
          <span>New chat</span>
        </motion.button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2">
        {menuItems.map(item => (
          <div key={item.key} className="mb-1">
            <button
              onClick={() => toggleSection(item.key)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-claude-hover transition-colors text-claude-text-muted text-sm"
            >
              <div className="flex items-center gap-2">
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                {item.count > 0 && (
                  <span className="text-xs text-claude-text-muted">{item.count}</span>
                )}
                {expandedSections[item.key] ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </div>
            </button>

            <AnimatePresence>
              {expandedSections[item.key] && item.key === 'chats' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  {/* Recents Label */}
                  {groupedChats.length > 0 && (
                    <p className="px-3 py-1 text-xs text-claude-text-muted mt-2">Recents</p>
                  )}

                  {groupedChats.map(group => (
                    <div key={group.label}>
                      {group.chats.map(chat => (
                        <motion.button
                          key={chat.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          onMouseEnter={() => setHoveredChat(chat.id)}
                          onMouseLeave={() => setHoveredChat(null)}
                          onClick={() => onSelectChat(chat.id)}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-colors group ${
                            currentChatId === chat.id
                              ? 'bg-claude-hover text-claude-text'
                              : 'text-claude-text-muted hover:bg-claude-hover hover:text-claude-text'
                          }`}
                        >
                          <span className="truncate flex-1 text-left">{chat.title}</span>
                          <AnimatePresence>
                            {hoveredChat === chat.id && (
                              <motion.button
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteChat(chat.id);
                                }}
                                className="p-1 rounded hover:bg-red-500/20 transition-colors"
                              >
                                <Trash2 className="w-3 h-3 text-claude-text-muted hover:text-red-400" />
                              </motion.button>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      ))}
                    </div>
                  ))}

                  {chats.length === 0 && (
                    <p className="px-3 py-2 text-xs text-claude-text-muted italic">
                      No conversations yet
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </nav>

      {/* API Key Button */}
      <div className="px-3 py-2">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onOpenApiKeyModal}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm ${
            hasApiKey
              ? 'bg-green-500/10 border border-green-500/30 text-green-400'
              : 'bg-claude-hover hover:bg-claude-input text-claude-text-muted hover:text-claude-text'
          }`}
        >
          {hasApiKey ? (
            <Check className="w-4 h-4" />
          ) : (
            <Key className="w-4 h-4" />
          )}
          <span>{hasApiKey ? 'API Key Set' : 'Set API Key'}</span>
        </motion.button>
      </div>

      {/* User Profile */}
      <div className="p-3 border-t border-claude-border">
        <motion.button
          whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
          className="w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium text-sm">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm text-claude-text">{userName}</p>
            <p className="text-xs text-claude-text-muted capitalize">{userPlan} plan</p>
          </div>
          <ChevronUp className="w-4 h-4 text-claude-text-muted" />
        </motion.button>
      </div>
    </motion.div>
  );
}
