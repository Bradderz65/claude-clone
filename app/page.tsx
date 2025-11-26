'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';
import { Sparkles } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import ChatMessage from '@/components/ChatMessage';
import ChatInput from '@/components/ChatInput';
import ApiKeyModal from '@/components/ApiKeyModal';
import CompareMode from '@/components/CompareMode';
import { Chat, Message, Project, UserSettings } from '@/types';
import {
  getChats,
  saveChat,
  deleteChat as deleteStoredChat,
  getProjects,
  getSettings,
  saveSettings,
} from '@/lib/storage';

export default function Home() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentChat, setCurrentChat] = useState<Chat | null>(null);
  const [settings, setSettings] = useState<UserSettings>({
    name: 'Brad',
    plan: 'free',
    theme: 'dark',
    model: 'x-ai/grok-4.1-fast:free',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState<Message | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showCompareMode, setShowCompareMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load data from localStorage on mount
  useEffect(() => {
    const loadedChats = getChats();
    const loadedProjects = getProjects();
    const loadedSettings = getSettings();
    const storedApiKey = localStorage.getItem('openrouter_api_key') || '';

    setChats(loadedChats);
    setProjects(loadedProjects);
    setSettings(loadedSettings);
    setApiKey(storedApiKey);
  }, []);

  // Save API key
  const handleSaveApiKey = useCallback((key: string) => {
    setApiKey(key);
    localStorage.setItem('openrouter_api_key', key);
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat?.messages, streamingMessage]);

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Create new chat
  const handleNewChat = useCallback(() => {
    setCurrentChat(null);
    setStreamingMessage(null);
  }, []);

  // Select existing chat
  const handleSelectChat = useCallback((chatId: string) => {
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
      setCurrentChat(chat);
      setStreamingMessage(null);
    }
  }, [chats]);

  // Delete chat
  const handleDeleteChat = useCallback((chatId: string) => {
    deleteStoredChat(chatId);
    setChats(prev => prev.filter(c => c.id !== chatId));
    if (currentChat?.id === chatId) {
      setCurrentChat(null);
    }
  }, [currentChat]);

  // Send message
  const handleSendMessage = useCallback(async (content: string) => {
    // Create user message
    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    // Create or update chat
    let chat = currentChat;
    if (!chat) {
      chat = {
        id: uuidv4(),
        title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    // Add user message
    const updatedMessages = [...chat.messages, userMessage];
    const updatedChat = {
      ...chat,
      messages: updatedMessages,
      updatedAt: new Date(),
    };

    setCurrentChat(updatedChat);
    setChats(prev => {
      const existing = prev.findIndex(c => c.id === updatedChat.id);
      if (existing >= 0) {
        const newChats = [...prev];
        newChats[existing] = updatedChat;
        return newChats;
      }
      return [updatedChat, ...prev];
    });
    saveChat(updatedChat);

    // Create placeholder for streaming message
    const assistantMessage: Message = {
      id: uuidv4(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    setStreamingMessage(assistantMessage);
    setIsLoading(true);

    try {
      // Abort previous request if any
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({
            role: m.role,
            content: m.content,
          })),
          model: settings.model,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get response');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullContent += parsed.content;
                setStreamingMessage(prev => prev ? {
                  ...prev,
                  content: fullContent,
                } : null);
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }

      // Save final message
      const finalAssistantMessage: Message = {
        ...assistantMessage,
        content: fullContent,
      };

      const finalChat = {
        ...updatedChat,
        messages: [...updatedMessages, finalAssistantMessage],
        updatedAt: new Date(),
      };

      setCurrentChat(finalChat);
      setChats(prev => {
        const existing = prev.findIndex(c => c.id === finalChat.id);
        if (existing >= 0) {
          const newChats = [...prev];
          newChats[existing] = finalChat;
          return newChats;
        }
        return [finalChat, ...prev];
      });
      saveChat(finalChat);
      setStreamingMessage(null);
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Request aborted');
      } else {
        console.error('Error sending message:', error);
        // Show error in streaming message
        setStreamingMessage(prev => prev ? {
          ...prev,
          content: `Error: ${error.message}. Please set your API key using the button in the sidebar.`,
        } : null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentChat, settings.model, apiKey]);

  // Handle model change
  const handleModelChange = useCallback((model: string) => {
    const newSettings = { ...settings, model };
    setSettings(newSettings);
    saveSettings(newSettings);
  }, [settings]);

  // Combine current messages with streaming message for display
  const displayMessages = currentChat?.messages || [];
  const allDisplayMessages = streamingMessage
    ? [...displayMessages, streamingMessage]
    : displayMessages;

  return (
    <div className="flex h-screen bg-claude-bg overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        chats={chats}
        projects={projects}
        currentChatId={currentChat?.id || null}
        userName={settings.name}
        userPlan={settings.plan}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        onOpenApiKeyModal={() => setShowApiKeyModal(true)}
        hasApiKey={!!apiKey}
      />

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={showApiKeyModal}
        onClose={() => setShowApiKeyModal(false)}
        onSave={handleSaveApiKey}
        currentKey={apiKey}
      />

      {/* Compare Mode */}
      <CompareMode
        isOpen={showCompareMode}
        onClose={() => setShowCompareMode(false)}
        apiKey={apiKey}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-end px-4 py-2 border-b border-claude-border/50">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-claude-sidebar text-claude-text-muted text-xs">
            <span>Free plan</span>
            <span className="text-claude-accent">·</span>
            <span className="text-claude-accent hover:underline cursor-pointer">Upgrade</span>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto">
          {allDisplayMessages.length === 0 ? (
            // Welcome Screen
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="h-full flex flex-col items-center justify-center px-4"
            >
              <div className="flex items-center gap-3 mb-8">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  <Sparkles className="w-10 h-10 text-claude-accent" />
                </motion.div>
                <h1 className="text-3xl font-light text-claude-text">
                  {getGreeting()}, <span className="font-medium">{settings.name}</span>
                </h1>
              </div>

              <div className="w-full max-w-3xl">
                <ChatInput
                  onSendMessage={handleSendMessage}
                  isLoading={isLoading}
                  model={settings.model}
                  onModelChange={handleModelChange}
                  apiKey={apiKey}
                  onCompareClick={() => setShowCompareMode(true)}
                />
              </div>

              {/* Quick Actions */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex gap-3 mt-8"
              >
                {[
                  'Explain a concept',
                  'Help me write',
                  'Analyze code',
                  'Brainstorm ideas',
                ].map((action, i) => (
                  <motion.button
                    key={action}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + i * 0.1 }}
                    whileHover={{ scale: 1.05, backgroundColor: 'rgba(212, 113, 74, 0.1)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSendMessage(`${action} for me`)}
                    className="px-4 py-2 rounded-full border border-claude-border text-claude-text-muted text-sm hover:text-claude-text hover:border-claude-accent/50 transition-all"
                  >
                    {action}
                  </motion.button>
                ))}
              </motion.div>
            </motion.div>
          ) : (
            // Messages
            <div className="max-w-4xl mx-auto py-4">
              <AnimatePresence mode="popLayout">
                {allDisplayMessages.map((message, index) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isStreaming={streamingMessage?.id === message.id}
                  />
                ))}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area (when in chat) */}
        {allDisplayMessages.length > 0 && (
          <div className="border-t border-claude-border/30 py-4">
            <ChatInput
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              model={settings.model}
              onModelChange={handleModelChange}
              apiKey={apiKey}
              onCompareClick={() => setShowCompareMode(true)}
            />
          </div>
        )}
      </main>
    </div>
  );
}
