'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import {
  X,
  Plus,
  Search,
  Loader2,
  Zap,
  Clock,
  Gauge,
  Send,
  Grid2X2,
  LayoutGrid,
  Sparkles,
  Check,
  Trash2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { CodeBlockCompact } from './CodeBlock';

interface OpenRouterModel {
  id: string;
  name: string;
  context_length?: number;
}

interface CompareResponse {
  modelId: string;
  modelName: string;
  content: string;
  isStreaming: boolean;
  error?: string;
  startTime: number;
  endTime?: number;
  tokenCount: number;
}

interface CompareModeProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
}

export default function CompareMode({ isOpen, onClose, apiKey }: CompareModeProps) {
  const [selectedModels, setSelectedModels] = useState<OpenRouterModel[]>([]);
  const [availableModels, setAvailableModels] = useState<OpenRouterModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [question, setQuestion] = useState('');
  const [responses, setResponses] = useState<CompareResponse[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  const [fullscreenModelId, setFullscreenModelId] = useState<string | null>(null);
  const modelPickerRef = useRef<HTMLDivElement>(null);
  const abortControllersRef = useRef<AbortController[]>([]);

  // Fetch models
  const fetchModels = useCallback(async () => {
    if (!apiKey || availableModels.length > 0) return;

    setModelsLoading(true);
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
      if (response.ok) {
        const data = await response.json();
        const sorted = (data.data || []).sort((a: OpenRouterModel, b: OpenRouterModel) => {
          const aFree = a.id.includes(':free');
          const bFree = b.id.includes(':free');
          if (aFree && !bFree) return -1;
          if (!aFree && bFree) return 1;
          return a.name.localeCompare(b.name);
        });
        setAvailableModels(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
    } finally {
      setModelsLoading(false);
    }
  }, [apiKey, availableModels.length]);

  useEffect(() => {
    if (isOpen && apiKey) {
      fetchModels();
    }
  }, [isOpen, apiKey, fetchModels]);

  // Close picker on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modelPickerRef.current && !modelPickerRef.current.contains(e.target as Node)) {
        setShowModelPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredModels = availableModels.filter(m =>
    (m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.id.toLowerCase().includes(searchQuery.toLowerCase())) &&
    !selectedModels.find(s => s.id === m.id)
  );

  const addModel = (model: OpenRouterModel) => {
    if (selectedModels.length < 6) {
      setSelectedModels([...selectedModels, model]);
    }
    setShowModelPicker(false);
    setSearchQuery('');
  };

  const removeModel = (modelId: string) => {
    setSelectedModels(selectedModels.filter(m => m.id !== modelId));
  };

  const isFreeModel = (id: string) => id.includes(':free');

  const markdownComponents = React.useMemo(() => ({
    code: ({ node, className, children, ...props }: any) => {
      const match = /language-(\w+)/.exec(className || '');
      const isInline = !match && !String(children).includes('\n');
      
      return (
        <CodeBlockCompact
          language={match ? match[1] : undefined}
          inline={isInline}
          className={className}
        >
          {children}
        </CodeBlockCompact>
      );
    },
    p: ({ children }: any) => <p className="mb-2 last:mb-0">{children}</p>,
    ul: ({ children }: any) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
    ol: ({ children }: any) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
    li: ({ children }: any) => <li>{children}</li>,
    h1: ({ children }: any) => <h1 className="text-lg font-bold mb-2 mt-3">{children}</h1>,
    h2: ({ children }: any) => <h2 className="text-base font-bold mb-2 mt-3">{children}</h2>,
    h3: ({ children }: any) => <h3 className="text-sm font-bold mb-2 mt-2">{children}</h3>,
    pre: ({ children }: any) => <>{children}</>,
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-2 border-claude-accent pl-3 my-2 text-claude-text-muted italic text-xs">
        {children}
      </blockquote>
    ),
    a: ({ href, children }: any) => (
      <a href={href} className="text-claude-accent hover:underline" target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
  }), []);

  // Count tokens roughly (split by spaces and punctuation)
  const countTokens = (text: string) => {
    return Math.ceil(text.split(/\s+/).length * 1.3);
  };

  // Send question to all models
  const sendToAllModels = async () => {
    if (!question.trim() || selectedModels.length === 0 || isComparing) return;

    // Abort any previous requests
    abortControllersRef.current.forEach(c => c.abort());
    abortControllersRef.current = [];

    setIsComparing(true);
    
    // Initialize responses
    const initialResponses: CompareResponse[] = selectedModels.map(model => ({
      modelId: model.id,
      modelName: model.name,
      content: '',
      isStreaming: true,
      startTime: Date.now(),
      tokenCount: 0,
    }));
    setResponses(initialResponses);

    // Send requests to all models in parallel
    const promises = selectedModels.map(async (model, index) => {
      const controller = new AbortController();
      abortControllersRef.current.push(controller);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({
            messages: [{ role: 'user', content: question }],
            model: model.id,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No reader');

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
                  setResponses(prev => prev.map((r, i) => 
                    i === index ? {
                      ...r,
                      content: fullContent,
                      tokenCount: countTokens(fullContent),
                    } : r
                  ));
                }
              } catch (e) {}
            }
          }
        }

        // Mark as complete
        setResponses(prev => prev.map((r, i) => 
          i === index ? {
            ...r,
            isStreaming: false,
            endTime: Date.now(),
          } : r
        ));
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          setResponses(prev => prev.map((r, i) => 
            i === index ? {
              ...r,
              isStreaming: false,
              error: error.message,
              endTime: Date.now(),
            } : r
          ));
        }
      }
    });

    await Promise.allSettled(promises);
    setIsComparing(false);
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getGridCols = () => {
    const count = selectedModels.length;
    if (count <= 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-2';
    if (count <= 4) return 'grid-cols-2';
    return 'grid-cols-3';
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-claude-bg flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-claude-border">
        <div className="flex items-center gap-3">
          <Grid2X2 className="w-5 h-5 text-claude-accent" />
          <h2 className="text-lg font-semibold text-claude-text">Compare Models</h2>
          <span className="text-sm text-claude-text-muted">
            ({selectedModels.length}/6 models selected)
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-claude-hover transition-colors"
        >
          <X className="w-5 h-5 text-claude-text-muted" />
        </button>
      </div>

      {/* Model Selection Bar */}
      <div className="px-6 py-3 border-b border-claude-border bg-claude-sidebar/50">
        <div className="flex items-center gap-2 flex-wrap">
          {selectedModels.map(model => (
            <motion.div
              key={model.id}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-claude-input border border-claude-border rounded-full"
            >
              {isFreeModel(model.id) && <Zap className="w-3 h-3 text-green-400" />}
              <span className="text-sm text-claude-text">{model.name}</span>
              <button
                onClick={() => removeModel(model.id)}
                className="p-0.5 rounded-full hover:bg-claude-hover"
              >
                <X className="w-3 h-3 text-claude-text-muted" />
              </button>
            </motion.div>
          ))}

          {/* Add Model Button */}
          {selectedModels.length < 6 && (
            <div className="relative" ref={modelPickerRef}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowModelPicker(!showModelPicker)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-claude-border rounded-full text-claude-text-muted hover:text-claude-text hover:border-claude-accent/50 transition-colors text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Model</span>
              </motion.button>

              <AnimatePresence>
                {showModelPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 mt-2 w-80 bg-claude-sidebar border border-claude-border rounded-lg shadow-2xl overflow-hidden z-50"
                  >
                    <div className="p-2 border-b border-claude-border">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-claude-text-muted" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search models..."
                          autoFocus
                          className="w-full pl-8 pr-3 py-2 bg-claude-input border border-claude-border rounded-lg text-sm text-claude-text placeholder-claude-text-muted focus:outline-none focus:border-claude-accent/50"
                        />
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {modelsLoading ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader2 className="w-5 h-5 text-claude-accent animate-spin" />
                        </div>
                      ) : filteredModels.length === 0 ? (
                        <div className="p-4 text-center text-sm text-claude-text-muted">
                          No models found
                        </div>
                      ) : (
                        filteredModels.slice(0, 50).map(model => (
                          <button
                            key={model.id}
                            onClick={() => addModel(model)}
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-claude-hover transition-colors text-left"
                          >
                            {isFreeModel(model.id) && <Zap className="w-3 h-3 text-green-400 flex-shrink-0" />}
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-claude-text truncate">{model.name}</div>
                              <div className="text-xs text-claude-text-muted truncate">{model.id}</div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Clear All Button */}
          {selectedModels.length > 0 && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setSelectedModels([]);
                setResponses([]);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-red-400 hover:bg-red-500/10 border border-red-500/30 rounded-full transition-colors text-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Responses Grid */}
      <div className="flex-1 overflow-auto p-6">
        {responses.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <LayoutGrid className="w-16 h-16 text-claude-text-muted/30 mx-auto mb-4" />
              <p className="text-claude-text-muted">
                Select models and ask a question to compare responses
              </p>
            </div>
          </div>
        ) : (
          <div className={`grid ${fullscreenModelId ? 'grid-cols-1' : getGridCols()} gap-4 h-full`}>
            {responses
              .filter(r => !fullscreenModelId || r.modelId === fullscreenModelId)
              .map((response, index) => (
              <motion.div
                key={response.modelId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex flex-col bg-claude-sidebar border border-claude-border rounded-xl overflow-hidden"
              >
                {/* Model Header */}
                <div className="flex items-center gap-2 px-4 py-3 border-b border-claude-border bg-claude-bg/50">
                  {isFreeModel(response.modelId) && <Zap className="w-4 h-4 text-green-400" />}
                  <span className="font-medium text-claude-text text-sm truncate flex-1">
                    {response.modelName}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFullscreenModelId(fullscreenModelId === response.modelId ? null : response.modelId)}
                      className="p-1 rounded hover:bg-claude-hover text-claude-text-muted hover:text-claude-text transition-colors"
                      title={fullscreenModelId === response.modelId ? "Exit Fullscreen" : "Fullscreen"}
                    >
                      {fullscreenModelId === response.modelId ? (
                        <Minimize2 className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </button>

                    {response.isStreaming && (
                      <Loader2 className="w-4 h-4 text-claude-accent animate-spin" />
                    )}
                    {!response.isStreaming && !response.error && (
                      <Check className="w-4 h-4 text-green-400" />
                    )}
                  </div>
                </div>

                {/* Response Content */}
                <div className="flex-1 overflow-auto">
                  <div 
                    className="p-4 cursor-text min-h-full"
                    onDoubleClick={() => setFullscreenModelId(fullscreenModelId === response.modelId ? null : response.modelId)}
                  >
                  {response.error ? (
                    <div className="text-red-400 text-sm">{response.error}</div>
                  ) : response.content ? (
                    <div className="message-content text-claude-text text-sm">
                      <ReactMarkdown
                        components={markdownComponents}
                      >
                        {response.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-claude-text-muted">
                      <div className="typing-dot w-2 h-2 bg-claude-accent rounded-full" />
                      <div className="typing-dot w-2 h-2 bg-claude-accent rounded-full" />
                      <div className="typing-dot w-2 h-2 bg-claude-accent rounded-full" />
                    </div>
                  )}
                  </div>
                </div>

                {/* Stats Footer */}
                {!response.isStreaming && response.endTime && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center justify-end gap-4 px-4 py-2 border-t border-claude-border bg-claude-bg/30 text-xs text-claude-text-muted"
                  >
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{formatTime(response.endTime - response.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Gauge className="w-3 h-3" />
                      <span>
                        {((response.tokenCount / ((response.endTime - response.startTime) / 1000)) || 0).toFixed(1)} tok/s
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{response.tokenCount} tokens</span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="px-6 py-4 border-t border-claude-border bg-claude-sidebar/50">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendToAllModels();
                }
              }}
              placeholder="Ask a question to compare models..."
              className="w-full px-4 py-3 bg-claude-input border border-claude-border rounded-xl text-claude-text placeholder-claude-text-muted resize-none focus:outline-none focus:border-claude-accent/50 text-sm"
              rows={2}
              disabled={isComparing}
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={sendToAllModels}
            disabled={!question.trim() || selectedModels.length === 0 || isComparing}
            className={`p-3 rounded-xl transition-all ${
              question.trim() && selectedModels.length > 0 && !isComparing
                ? 'bg-claude-accent text-white hover:bg-claude-accent/80'
                : 'bg-claude-hover text-claude-text-muted cursor-not-allowed'
            }`}
          >
            {isComparing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </motion.button>
        </div>
        <p className="text-center text-xs text-claude-text-muted mt-2">
          Press Enter to send to all {selectedModels.length} selected model{selectedModels.length !== 1 ? 's' : ''}
        </p>
      </div>
    </motion.div>
  );
}
