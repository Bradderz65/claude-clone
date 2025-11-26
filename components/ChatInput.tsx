'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  ArrowUpDown,
  Clock,
  ArrowUp,
  Paperclip,
  Mic,
  ChevronDown,
  X,
  Search,
  Loader2,
  Sparkles,
  Zap,
  Grid2X2,
} from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  model: string;
  onModelChange: (model: string) => void;
  apiKey: string;
  onCompareClick?: () => void;
}

interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
}

const DEFAULT_MODEL = {
  id: 'x-ai/grok-4.1-fast:free',
  name: 'Grok 4.1 Fast (Free)',
  description: 'Fast & capable',
};

export default function ChatInput({
  onSendMessage,
  isLoading,
  model,
  onModelChange,
  apiKey,
  onCompareClick,
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modelPickerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch models from OpenRouter
  const fetchModels = useCallback(async () => {
    if (!apiKey) {
      setModels([]);
      return;
    }

    setModelsLoading(true);
    setModelsError('');

    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();
      // Sort by name and filter to show most useful models first
      const sortedModels = (data.data || [])
        .sort((a: OpenRouterModel, b: OpenRouterModel) => {
          // Prioritize free models
          const aFree = a.id.includes(':free');
          const bFree = b.id.includes(':free');
          if (aFree && !bFree) return -1;
          if (!aFree && bFree) return 1;
          return a.name.localeCompare(b.name);
        });
      
      setModels(sortedModels);
    } catch (error) {
      console.error('Error fetching models:', error);
      setModelsError('Failed to load models');
    } finally {
      setModelsLoading(false);
    }
  }, [apiKey]);

  // Fetch models when picker opens
  useEffect(() => {
    if (showModelPicker && models.length === 0 && apiKey) {
      fetchModels();
    }
  }, [showModelPicker, models.length, apiKey, fetchModels]);

  // Focus search when picker opens
  useEffect(() => {
    if (showModelPicker && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [showModelPicker]);

  // Filter models based on search
  const filteredModels = models.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [message]);

  // Close model picker on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target as Node)) {
        setShowModelPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!message.trim() || isLoading) return;
    onSendMessage(message.trim());
    setMessage('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Get current model name
  const currentModel = models.find(m => m.id === model) || { id: model, name: model.split('/').pop()?.replace(':free', ' (Free)') || 'Select Model' };

  const formatModelName = (name: string) => {
    // Shorten long model names for display
    if (name.length > 25) {
      return name.slice(0, 22) + '...';
    }
    return name;
  };

  const isFreeModel = (id: string) => id.includes(':free');

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-4">
      <motion.div
        animate={{
          boxShadow: isFocused
            ? '0 0 0 2px rgba(212, 113, 74, 0.3), 0 4px 20px rgba(0, 0, 0, 0.3)'
            : '0 2px 10px rgba(0, 0, 0, 0.2)',
        }}
        className="relative bg-claude-input rounded-2xl border border-claude-border"
      >
        {/* Input Area */}
        <div className="flex items-end gap-2 p-3">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="How can I help you today?"
            className="flex-1 bg-transparent text-claude-text placeholder-claude-text-muted resize-none outline-none min-h-[24px] max-h-[200px] py-1 text-sm leading-relaxed"
            rows={1}
            disabled={isLoading}
          />
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between px-3 pb-3">
          <div className="flex items-center gap-1">
            {/* Attach Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-lg hover:bg-claude-hover transition-colors text-claude-text-muted hover:text-claude-text"
            >
              <Plus className="w-4 h-4" />
            </motion.button>

            {/* Compare Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onCompareClick}
              className="p-2 rounded-lg hover:bg-claude-hover transition-colors text-claude-text-muted hover:text-claude-text group relative"
              title="Compare Models"
            >
              <Grid2X2 className="w-4 h-4" />
              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs bg-claude-sidebar border border-claude-border rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                Compare Models
              </span>
            </motion.button>

            {/* History Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 rounded-lg hover:bg-claude-hover transition-colors text-claude-text-muted hover:text-claude-text"
            >
              <Clock className="w-4 h-4" />
            </motion.button>
          </div>

          <div className="flex items-center gap-2">
            {/* Model Picker */}
            <div className="relative" ref={modelPickerRef}>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setShowModelPicker(!showModelPicker);
                  setSearchQuery('');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-claude-hover transition-colors text-claude-text-muted text-sm"
              >
                {isFreeModel(model) && <Zap className="w-3 h-3 text-green-400" />}
                <span>{formatModelName(currentModel.name)}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showModelPicker ? 'rotate-180' : ''}`} />
              </motion.button>

              <AnimatePresence>
                {showModelPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="fixed bottom-20 right-4 w-80 bg-claude-sidebar border border-claude-border rounded-lg shadow-2xl overflow-hidden z-[100]"
                    style={{ maxHeight: 'calc(100vh - 160px)' }}
                  >
                    {/* Search Input */}
                    <div className="p-2 border-b border-claude-border">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-claude-text-muted" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search models..."
                          className="w-full pl-8 pr-3 py-2 bg-claude-input border border-claude-border rounded-lg text-sm text-claude-text placeholder-claude-text-muted focus:outline-none focus:border-claude-accent/50"
                        />
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-claude-hover"
                          >
                            <X className="w-3 h-3 text-claude-text-muted" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Models List */}
                    <div className="max-h-[50vh] overflow-y-auto">
                      {modelsLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="w-5 h-5 text-claude-accent animate-spin" />
                          <span className="ml-2 text-sm text-claude-text-muted">Loading models...</span>
                        </div>
                      ) : modelsError ? (
                        <div className="p-4 text-center">
                          <p className="text-sm text-red-400">{modelsError}</p>
                          <button
                            onClick={fetchModels}
                            className="mt-2 text-xs text-claude-accent hover:underline"
                          >
                            Try again
                          </button>
                        </div>
                      ) : !apiKey ? (
                        <div className="p-4 text-center">
                          <p className="text-sm text-claude-text-muted">Set API key to load models</p>
                        </div>
                      ) : filteredModels.length === 0 ? (
                        <div className="p-4 text-center">
                          <p className="text-sm text-claude-text-muted">No models found</p>
                        </div>
                      ) : (
                        filteredModels.map((m) => (
                          <button
                            key={m.id}
                            onClick={() => {
                              onModelChange(m.id);
                              setShowModelPicker(false);
                              setSearchQuery('');
                            }}
                            className={`w-full flex items-start gap-2 px-3 py-2 text-left hover:bg-claude-hover transition-colors ${
                              m.id === model ? 'bg-claude-hover' : ''
                            }`}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                {isFreeModel(m.id) && (
                                  <Zap className="w-3 h-3 text-green-400 flex-shrink-0" />
                                )}
                                <span className="text-sm text-claude-text truncate">{m.name}</span>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-claude-text-muted truncate">{m.id}</span>
                                {m.context_length && (
                                  <span className="text-xs text-claude-text-muted/60">
                                    {(m.context_length / 1000).toFixed(0)}k ctx
                                  </span>
                                )}
                              </div>
                            </div>
                            {m.id === model && (
                              <div className="w-2 h-2 rounded-full bg-claude-accent flex-shrink-0 mt-1.5" />
                            )}
                          </button>
                        ))
                      )}
                    </div>

                    {/* Footer with count */}
                    {models.length > 0 && (
                      <div className="px-3 py-2 border-t border-claude-border bg-claude-bg/50">
                        <p className="text-xs text-claude-text-muted">
                          {filteredModels.length} of {models.length} models
                          {searchQuery && ' (filtered)'}
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Send Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleSubmit()}
              disabled={!message.trim() || isLoading}
              className={`p-2 rounded-lg transition-all ${
                message.trim() && !isLoading
                  ? 'bg-claude-accent text-white hover:bg-claude-accent/80'
                  : 'bg-claude-hover text-claude-text-muted cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <ArrowUp className="w-4 h-4" />
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Disclaimer */}
      <p className="text-center text-xs text-claude-text-muted mt-3">
        Claude can make mistakes. Please verify important information.
      </p>
    </div>
  );
}
