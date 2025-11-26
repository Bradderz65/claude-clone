'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Key, Check, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (apiKey: string) => void;
  currentKey: string;
}

export default function ApiKeyModal({ isOpen, onClose, onSave, currentKey }: ApiKeyModalProps) {
  const [apiKey, setApiKey] = useState(currentKey);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setApiKey(currentKey);
    setVerifyStatus(currentKey ? 'success' : 'idle');
  }, [currentKey, isOpen]);

  const verifyApiKey = async () => {
    if (!apiKey.trim()) {
      setVerifyStatus('error');
      setErrorMessage('Please enter an API key');
      return;
    }

    setIsVerifying(true);
    setVerifyStatus('idle');
    setErrorMessage('');

    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey.trim()}`,
        },
      });

      if (response.ok) {
        setVerifyStatus('success');
        onSave(apiKey.trim());
      } else {
        setVerifyStatus('error');
        if (response.status === 401) {
          setErrorMessage('Invalid API key. Please check and try again.');
        } else {
          setErrorMessage(`Verification failed: ${response.status}`);
        }
      }
    } catch (error) {
      setVerifyStatus('error');
      setErrorMessage('Network error. Please check your connection.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setApiKey(text);
      setVerifyStatus('idle');
    } catch (error) {
      console.error('Failed to paste:', error);
    }
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return key;
    return key.slice(0, 4) + '•'.repeat(key.length - 8) + key.slice(-4);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md mx-4 bg-claude-sidebar border border-claude-border rounded-xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-claude-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-claude-accent/10">
                <Key className="w-5 h-5 text-claude-accent" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-claude-text">API Key Settings</h2>
                <p className="text-xs text-claude-text-muted">Configure your OpenRouter API key</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-claude-hover transition-colors"
            >
              <X className="w-5 h-5 text-claude-text-muted" />
            </button>
          </div>

          {/* Content */}
          <div className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-claude-text mb-2">
                OpenRouter API Key
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    setVerifyStatus('idle');
                  }}
                  placeholder="sk-or-v1-..."
                  className="w-full px-4 py-3 pr-20 bg-claude-input border border-claude-border rounded-lg text-claude-text placeholder-claude-text-muted focus:outline-none focus:border-claude-accent/50 focus:ring-1 focus:ring-claude-accent/30 transition-all text-sm font-mono"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    onClick={() => setShowKey(!showKey)}
                    className="p-1.5 rounded hover:bg-claude-hover transition-colors"
                  >
                    {showKey ? (
                      <EyeOff className="w-4 h-4 text-claude-text-muted" />
                    ) : (
                      <Eye className="w-4 h-4 text-claude-text-muted" />
                    )}
                  </button>
                  <button
                    onClick={handlePaste}
                    className="px-2 py-1 text-xs text-claude-accent hover:bg-claude-accent/10 rounded transition-colors"
                  >
                    Paste
                  </button>
                </div>
              </div>
            </div>

            {/* Status Messages */}
            <AnimatePresence mode="wait">
              {verifyStatus === 'success' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 px-3 py-2 bg-green-500/10 border border-green-500/30 rounded-lg"
                >
                  <Check className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-green-400">API key verified and saved!</span>
                </motion.div>
              )}

              {verifyStatus === 'error' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-lg"
                >
                  <AlertCircle className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-red-400">{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Info */}
            <div className="text-xs text-claude-text-muted space-y-1">
              <p>Get your free API key from <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-claude-accent hover:underline">openrouter.ai/keys</a></p>
              <p>Your key is stored locally in your browser and never sent to our servers.</p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-claude-border bg-claude-bg/50">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-claude-text-muted hover:text-claude-text hover:bg-claude-hover rounded-lg transition-colors"
            >
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={verifyApiKey}
              disabled={isVerifying || !apiKey.trim()}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                isVerifying || !apiKey.trim()
                  ? 'bg-claude-hover text-claude-text-muted cursor-not-allowed'
                  : 'bg-claude-accent text-white hover:bg-claude-accent/80'
              }`}
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : verifyStatus === 'success' ? (
                <>
                  <Check className="w-4 h-4" />
                  Verified
                </>
              ) : (
                <>
                  <Key className="w-4 h-4" />
                  Verify & Save
                </>
              )}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
